-- V36: a picture in the School Question Bank can belong to one medium.
-- ALL = shown in both mediums (default, all old pictures), EN = English medium only, AS = Assamese medium only.
-- Run once in Supabase -> SQL Editor. Safe to run again.
alter table public.school_question_bank_blocks
  add column if not exists image_lang text not null default 'ALL';
alter table public.school_question_bank_blocks
  drop constraint if exists school_question_bank_blocks_image_lang_check;
alter table public.school_question_bank_blocks
  add constraint school_question_bank_blocks_image_lang_check check (image_lang in ('ALL','EN','AS'));
