-- V69: online assignments for typed answers (Fill in the blanks / One word)
-- Run ONCE in Supabase > SQL Editor, BEFORE using the V69 files.
-- Safe to run again.
--
-- What it does
--  1. questions gets two new columns: question_type ('TYPED' for typed questions, empty for MCQ)
--     and accepted_answers (list of all correct answers, any one of them is accepted).
--  2. Typed answers are marked ignoring capital / small letters, extra spaces and
--     leading / trailing punctuation (. , ; : ! ? and quotes).
--  3. accepted_answers is hidden from students while they answer (like the answer key).
--  4. answers.selected_option can hold the typed text.

alter table public.questions add column if not exists question_type text;
alter table public.questions add column if not exists accepted_answers jsonb;

do $$
declare r record; t text;
begin
  for r in
    select c.conname from pg_constraint c
    where c.conrelid = 'public.answers'::regclass and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%selected_option%'
  loop
    execute format('alter table public.answers drop constraint %I', r.conname);
  end loop;
  select data_type into t from information_schema.columns
   where table_schema='public' and table_name='answers' and column_name='selected_option';
  if t is not null and t <> 'text' then
    begin
      alter table public.answers alter column selected_option type text;
    exception when others then
      raise warning 'Could not change answers.selected_option to text: %', sqlerrm;
    end;
  end if;
end $$;

create or replace function public.v69_norm_answer(t text)
returns text
language sql
immutable
as $$
  select lower(btrim(regexp_replace(
           regexp_replace(coalesce(t, ''), '\s+', ' ', 'g'),
           '^[\s"''.,;:!?]+|[\s"''.,;:!?]+$', '', 'g')));
$$;

create or replace function public.v13_strip_answer_fields(j jsonb)
returns jsonb
language sql
immutable
as $$
  select coalesce(j, '{}'::jsonb)
    - 'correct_option' - 'correct_answer' - 'explanation'
    - 'solution_image_url' - 'solution_video_url' - 'solution_text'
    - 'answer_key' - 'accepted_answers';
$$;

create or replace function public.student_submit_assignment(
  p_assignment_id uuid,
  p_answers jsonb,
  p_video_completed boolean default false
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_attempt_no integer;
  v_attempt_id uuid;
  v_total integer;
  v_score integer;
  v_mock_perf jsonb;
  v_school_perf jsonb;
begin
  if v_uid is null then
    raise exception 'Please log in again.' using errcode = '42501';
  end if;

  select greatest(1, coalesce(s.current_attempt_number, 1))
    into v_attempt_no
  from public.assignment_students s
  where s.assignment_id = p_assignment_id and s.student_id = v_uid
  for update;

  if not found then
    raise exception 'This assignment is no longer assigned to your account.' using errcode = '42501';
  end if;

  perform public.v30_assert_assignment_open(p_assignment_id, v_uid, interval '5 minutes');   -- V30

  if exists (
    select 1 from public.attempts a
    where a.assignment_id = p_assignment_id
      and a.student_id = v_uid
      and a.attempt_number = v_attempt_no
  ) then
    raise exception 'ALREADY_SUBMITTED' using errcode = '23505';
  end if;

  create temporary table if not exists v13_tmp_marking(
    question_id uuid, selected_option text, is_correct boolean,
    src_mock uuid, src_school uuid
  ) on commit drop;
  truncate v13_tmp_marking;

  insert into v13_tmp_marking(question_id, selected_option, is_correct, src_mock, src_school)
  select q.id,
         case when q.question_type = 'TYPED'
              then nullif(left(btrim(coalesce(sa.selected_option, '')), 300), '')
              else nullif(upper(trim(sa.selected_option)), '') end,
         case when q.question_type = 'TYPED'
              then (public.v69_norm_answer(sa.selected_option) <> ''
                    and exists (
                      select 1 from jsonb_array_elements_text(coalesce(q.accepted_answers, '[]'::jsonb)) acc(t)
                      where public.v69_norm_answer(acc.t) = public.v69_norm_answer(sa.selected_option)))
              else coalesce(nullif(upper(trim(sa.selected_option)), '') = upper(trim(q.correct_option)), false) end,
         nullif(to_jsonb(q)->>'source_mock_question_id', '')::uuid,
         nullif(to_jsonb(q)->>'source_school_question_bank_id', '')::uuid
  from public.questions q
  left join lateral (
    select x->>'selected_option' as selected_option
    from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) x
    where x->>'question_id' = q.id::text
    limit 1
  ) sa on true
  where q.assignment_id = p_assignment_id;

  select count(*), count(*) filter (where is_correct)
    into v_total, v_score
  from v13_tmp_marking;

  if v_total = 0 then
    raise exception 'No questions are available for this assignment.';
  end if;

  begin
    insert into public.attempts
      (assignment_id, student_id, score, total_questions, video_completed,
       submitted_at, attempt_number)
    values
      (p_assignment_id, v_uid, v_score, v_total, coalesce(p_video_completed, false),
       now(), v_attempt_no)
    returning id into v_attempt_id;
  exception when unique_violation then
    raise exception 'ALREADY_SUBMITTED' using errcode = '23505';
  end;

  insert into public.answers (attempt_id, question_id, selected_option, is_correct)
  select v_attempt_id, question_id, selected_option, is_correct
  from v13_tmp_marking;

  select coalesce(jsonb_agg(jsonb_build_object('mock_question_id', src_mock, 'is_correct', is_correct)), '[]'::jsonb)
    into v_mock_perf from v13_tmp_marking where src_mock is not null;
  select coalesce(jsonb_agg(jsonb_build_object('source_school_question_bank_id', src_school, 'is_correct', is_correct)), '[]'::jsonb)
    into v_school_perf from v13_tmp_marking where src_school is not null;

  if jsonb_array_length(v_mock_perf) > 0 then
    begin
      perform public.record_student_question_results(v_uid, v_mock_perf);
    exception when others then
      raise warning 'record_student_question_results failed: %', sqlerrm;
    end;
  end if;
  if jsonb_array_length(v_school_perf) > 0 then
    begin
      perform public.record_school_student_question_results(v_uid, v_school_perf);
    exception when others then
      raise warning 'record_school_student_question_results failed: %', sqlerrm;
    end;
  end if;

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score', v_score,
    'total_questions', v_total,
    'attempt_number', v_attempt_no
  );
end;
$$;
revoke all on function public.v69_norm_answer(text) from public;
grant execute on function public.v69_norm_answer(text) to authenticated;
revoke all on function public.student_submit_assignment(uuid, jsonb, boolean) from public;
grant execute on function public.student_submit_assignment(uuid, jsonb, boolean) to authenticated;
