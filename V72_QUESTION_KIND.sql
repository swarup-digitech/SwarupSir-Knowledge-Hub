-- V72: remembers the question type (MCQ / TF / ONEWORD / FIB) of each assignment question,
-- so the student screen can group the questions into sections.
-- Run ONCE in Supabase > SQL Editor. Safe to run again.
alter table public.questions add column if not exists q_kind text;
