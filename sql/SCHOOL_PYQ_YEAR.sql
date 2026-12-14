-- School Course Question Bank: PYQ (previous year question) field. Safe to re-run.
alter table public.school_question_bank_questions add column if not exists pyq_year text;
create index if not exists idx_school_qb_pyq on public.school_question_bank_questions(teacher_id, pyq_year) where pyq_year is not null;
