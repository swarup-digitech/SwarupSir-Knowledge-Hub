-- Previous-knowledge Test : Swarup Sir's Knowledge Hub
-- Run the whole file once in the Supabase SQL Editor.
-- It makes five NEW tables (pk_...). It does not change your old tables.

-- ===== Part 1: tables =====
CREATE TABLE IF NOT EXISTS public.pk_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_level text NOT NULL,
  title text NOT NULL,
  set_name text NOT NULL DEFAULT 'Set 1',
  full_marks int NOT NULL,
  minutes int,
  test_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, class_level, set_name)
);
ALTER TABLE public.pk_tests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pk_tests_own ON public.pk_tests;
CREATE POLICY pk_tests_own ON public.pk_tests FOR ALL TO authenticated
  USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.pk_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  test_id uuid NOT NULL REFERENCES public.pk_tests(id) ON DELETE CASCADE,
  code text NOT NULL,
  name_en text NOT NULL,
  name_as text NOT NULL,
  prepares_for text,
  suggestion_en text,
  suggestion_as text,
  UNIQUE (test_id, code)
);
ALTER TABLE public.pk_topics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pk_topics_own ON public.pk_topics;
CREATE POLICY pk_topics_own ON public.pk_topics FOR ALL TO authenticated
  USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.pk_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  test_id uuid NOT NULL REFERENCES public.pk_tests(id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES public.pk_topics(id) ON DELETE CASCADE,
  q_no int NOT NULL,
  question_en text NOT NULL,
  question_as text NOT NULL,
  options_en jsonb NOT NULL,
  options_as jsonb NOT NULL,
  answer text NOT NULL CHECK (answer IN ('A','B','C','D')),
  image_en text,
  image_as text,
  UNIQUE (test_id, q_no)
);
ALTER TABLE public.pk_questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pk_questions_own ON public.pk_questions;
CREATE POLICY pk_questions_own ON public.pk_questions FOR ALL TO authenticated
  USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.pk_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  test_id uuid NOT NULL REFERENCES public.pk_tests(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_no int NOT NULL DEFAULT 1,
  medium text NOT NULL DEFAULT 'en' CHECK (medium IN ('en','as')),
  marked text NOT NULL,          -- one letter per question; '-' means blank
  score int NOT NULL,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (test_id, student_id, attempt_no)
);
ALTER TABLE public.pk_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pk_attempts_own ON public.pk_attempts;
CREATE POLICY pk_attempts_own ON public.pk_attempts FOR ALL TO authenticated
  USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.pk_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_id uuid NOT NULL UNIQUE REFERENCES public.pk_attempts(id) ON DELETE CASCADE,
  percent numeric(5,2) NOT NULL,
  level int NOT NULL CHECK (level BETWEEN 1 AND 4),
  topic_result jsonb NOT NULL,
  suggestions jsonb,
  teacher_remark text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pk_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pk_reports_own ON public.pk_reports;
CREATE POLICY pk_reports_own ON public.pk_reports FOR ALL TO authenticated
  USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());


-- ===== Part 3: question bank and paper generation =====
CREATE TABLE IF NOT EXISTS public.pk_bank_topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_level text NOT NULL,
  part text NOT NULL DEFAULT '',
  part_as text,
  name_en text NOT NULL,
  name_as text,
  prepares_for text,
  suggestion_en text,
  suggestion_as text,
  sort int,
  UNIQUE (teacher_id, class_level, part, name_en)
);
ALTER TABLE public.pk_bank_topics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pk_bank_topics_own ON public.pk_bank_topics;
CREATE POLICY pk_bank_topics_own ON public.pk_bank_topics FOR ALL TO authenticated
  USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.pk_bank (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_level text NOT NULL,
  part text NOT NULL,
  topic text NOT NULL,
  question_en text,
  question_as text,
  options_en jsonb NOT NULL,
  options_as jsonb NOT NULL,
  answer text NOT NULL CHECK (answer IN ('A','B','C','D')),
  image_en text,
  image_as text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.pk_bank ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pk_bank_own ON public.pk_bank;
CREATE POLICY pk_bank_own ON public.pk_bank FOR ALL TO authenticated
  USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

ALTER TABLE public.pk_tests ADD COLUMN IF NOT EXISTS sets jsonb;
ALTER TABLE public.pk_topics ADD COLUMN IF NOT EXISTS part text;
ALTER TABLE public.pk_topics ADD COLUMN IF NOT EXISTS part_as text;
ALTER TABLE public.pk_questions ADD COLUMN IF NOT EXISTS part text;
ALTER TABLE public.pk_questions ADD COLUMN IF NOT EXISTS part_as text;
ALTER TABLE public.pk_attempts ADD COLUMN IF NOT EXISTS set_code text NOT NULL DEFAULT 'A';

-- ===== Part 2: Class IX test =====
DO $pk$
DECLARE
  v_email   text := 'PUT-YOUR-LOGIN-EMAIL-HERE';   -- <== change only this line
  v_teacher uuid;
  v_test    uuid;
BEGIN
  SELECT id INTO v_teacher FROM auth.users WHERE lower(email) = lower(v_email);
  IF v_teacher IS NULL THEN
    RAISE EXCEPTION 'No login found for %. Type your teacher login email in the v_email line.', v_email;
  END IF;

  IF EXISTS (SELECT 1 FROM public.pk_tests WHERE teacher_id = v_teacher AND class_level = 'IX' AND set_name = 'Set 1') THEN
    RAISE NOTICE 'Class IX Set 1 is already saved. Nothing changed.';
    RETURN;
  END IF;

  INSERT INTO public.pk_tests (teacher_id, class_level, title, set_name, full_marks, minutes)
  VALUES (v_teacher, 'IX', 'Previous Knowledge Test: Class IX Mathematics', 'Set 1', 60, 75)
  RETURNING id INTO v_test;

  INSERT INTO public.pk_topics (test_id, teacher_id, code, name_en, name_as, prepares_for, suggestion_en, suggestion_as) VALUES
    (v_test, v_teacher, 'T01', 'Integers, primes, HCF and LCM', 'অখণ্ড সংখ্যা, মৌলিক সংখ্যা, গ.সা.উ. আৰু ল.সা.গু.', 'Number Systems', 'Practise sign rules with integers and find HCF and LCM by prime factorisation.', 'অখণ্ড সংখ্যাৰ চিহ্নৰ নিয়ম অভ্যাস কৰা আৰু মৌলিক উৎপাদকৰ সহায়ত গ.সা.উ. আৰু ল.সা.গু. উলিওৱা।'),
    (v_test, v_teacher, 'T02', 'Fractions, rational numbers and decimals', 'ভগ্নাংশ, পৰিমেয় সংখ্যা আৰু দশমিক', 'Number Systems', 'Revise the four operations on fractions and mixed numbers, and change decimals into fractions.', 'ভগ্নাংশ আৰু মিশ্ৰ সংখ্যাৰ চাৰিওটা প্ৰক্ৰিয়া পুনৰ অভ্যাস কৰা আৰু দশমিকক ভগ্নাংশলৈ নিয়া শিকা।'),
    (v_test, v_teacher, 'T03', 'Roots and exponents', 'মূল আৰু ঘাত', 'Number Systems', 'Learn squares and cubes up to 20 and revise the laws of exponents.', '২০ লৈকে বৰ্গ আৰু ঘন মনত ৰাখা আৰু ঘাতৰ সূত্ৰবোৰ পুনৰ পঢ়া।'),
    (v_test, v_teacher, 'T04', 'Percentage, profit and interest', 'শতকৰা, লাভ আৰু সুত', 'Number Systems', 'Practise percentage, profit and loss, and simple interest problems.', 'শতকৰা, লাভ-লোকচান আৰু সৰল সুতৰ অংক অভ্যাস কৰা।'),
    (v_test, v_teacher, 'T05', 'Algebraic expressions and identities', 'বীজগণিতীয় ৰাশি আৰু অভেদ', 'Polynomials', 'Revise like terms, the standard identities and simple factorisation.', 'সদৃশ পদ, মৌলিক অভেদবোৰ আৰু সহজ উৎপাদক বিশ্লেষণ পুনৰ অভ্যাস কৰা।'),
    (v_test, v_teacher, 'T06', 'Linear equations in one variable', 'এটা চলকৰ ৰৈখিক সমীকৰণ', 'Linear Equations in Two Variables', 'Solve equations step by step, including equations with fractions.', 'ভগ্নাংশ থকা সমীকৰণকে ধৰি সমীকৰণ ঢাপে ঢাপে সমাধান কৰা অভ্যাস কৰা।'),
    (v_test, v_teacher, 'T07', 'Coordinates and graphs', 'স্থানাংক আৰু লেখ', 'Coordinate Geometry', 'Plot points on graph paper and name their quadrant or axis.', 'লেখ কাগজত বিন্দু স্থাপন কৰা আৰু চোক বা অক্ষ চিনাক্ত কৰা।'),
    (v_test, v_teacher, 'T08', 'Lines and angles', 'ৰেখা আৰু কোণ', 'Lines and Angles', 'Revise complementary, supplementary and vertically opposite angles and parallel lines.', 'পূৰক, সম্পূৰক, বিপ্ৰতীপ কোণ আৰু সমান্তৰাল ৰেখাৰ কোণ পুনৰ পঢ়া।'),
    (v_test, v_teacher, 'T09', 'Triangles', 'ত্ৰিভুজ', 'Triangles', 'Revise the angle sum, exterior angle, Pythagoras theorem and congruence tests.', 'ত্ৰিভুজৰ কোণৰ সমষ্টি, বহিঃকোণ, পাইথাগোৰাছৰ উপপাদ্য আৰু সৰ্বসমতাৰ চৰ্তবোৰ পুনৰ পঢ়া।'),
    (v_test, v_teacher, 'T10', 'Quadrilaterals and circles', 'চতুৰ্ভুজ আৰু বৃত্ত', 'Quadrilaterals and Circles', 'Revise the properties of quadrilaterals and the parts of a circle.', 'চতুৰ্ভুজৰ ধৰ্ম আৰু বৃত্তৰ অংশবোৰ পুনৰ পঢ়া।'),
    (v_test, v_teacher, 'T11', 'Mensuration: perimeter, area and volume', 'পৰিমিতি: পৰিসীমা, কালি আৰু আয়তন', 'Heron’s Formula; Surface Areas and Volumes', 'Write each formula with its unit and practise it on a drawn figure.', 'প্ৰতিটো সূত্ৰ এককসহ লিখা আৰু চিত্ৰ আঁকি অভ্যাস কৰা।'),
    (v_test, v_teacher, 'T12', 'Data and probability', 'তথ্য আৰু সম্ভাৱিতা', 'Statistics and Probability', 'Practise mean, median, mode and simple probability.', 'মাধ্য, মধ্যমা, বহুলক আৰু সহজ সম্ভাৱিতাৰ অংক অভ্যাস কৰা।');

  INSERT INTO public.pk_questions (test_id, teacher_id, topic_id, q_no, question_en, question_as, options_en, options_as, answer, image_en, image_as)
  SELECT v_test, v_teacher, t.id, q.q_no, q.question_en, q.question_as, q.options_en, q.options_as, q.answer, q.image_en, q.image_as
  FROM (VALUES

    (1, 'T01', 'Which of these is not a whole number?',
      'তলৰ কোনটো পূৰ্ণ সংখ্যা নহয়?',
      '["\\(0\\)", "\\(7\\)", "\\(-3\\)", "\\(15\\)"]'::jsonb,
      '["\\(0\\)", "\\(7\\)", "\\(-3\\)", "\\(15\\)"]'::jsonb, 'C', NULL, NULL),
    (2, 'T01', '\((-8)+5-(-6)=\)',
      '\((-8)+5-(-6)=\)',
      '["\\(3\\)", "\\(-9\\)", "\\(7\\)", "\\(-3\\)"]'::jsonb,
      '["\\(3\\)", "\\(-9\\)", "\\(7\\)", "\\(-3\\)"]'::jsonb, 'A', NULL, NULL),
    (3, 'T01', '\((-12)\times(-3)\div4=\)',
      '\((-12)\times(-3)\div4=\)',
      '["\\(-9\\)", "\\(9\\)", "\\(36\\)", "\\(-36\\)"]'::jsonb,
      '["\\(-9\\)", "\\(9\\)", "\\(36\\)", "\\(-36\\)"]'::jsonb, 'B', NULL, NULL),
    (4, 'T01', 'Which of these is a prime number?',
      'তলৰ কোনটো মৌলিক সংখ্যা?',
      '["\\(1\\)", "\\(9\\)", "\\(2\\)", "\\(15\\)"]'::jsonb,
      '["\\(1\\)", "\\(9\\)", "\\(2\\)", "\\(15\\)"]'::jsonb, 'C', NULL, NULL),
    (5, 'T01', 'The HCF of 24 and 36 is',
      '24 আৰু 36 ৰ গ.সা.উ. হ’ল',
      '["\\(6\\)", "\\(72\\)", "\\(4\\)", "\\(12\\)"]'::jsonb,
      '["\\(6\\)", "\\(72\\)", "\\(4\\)", "\\(12\\)"]'::jsonb, 'D', NULL, NULL),
    (6, 'T01', 'The LCM of 12 and 18 is',
      '12 আৰু 18 ৰ ল.সা.গু. হ’ল',
      '["\\(6\\)", "\\(36\\)", "\\(72\\)", "\\(216\\)"]'::jsonb,
      '["\\(6\\)", "\\(36\\)", "\\(72\\)", "\\(216\\)"]'::jsonb, 'B', NULL, NULL),
    (7, 'T02', '\(\dfrac23+\dfrac14=\)',
      '\(\dfrac23+\dfrac14=\)',
      '["\\(\\dfrac37\\)", "\\(\\dfrac{11}{12}\\)", "\\(\\dfrac3{12}\\)", "\\(\\dfrac2{12}\\)"]'::jsonb,
      '["\\(\\dfrac37\\)", "\\(\\dfrac{11}{12}\\)", "\\(\\dfrac3{12}\\)", "\\(\\dfrac2{12}\\)"]'::jsonb, 'B', NULL, NULL),
    (8, 'T02', 'Which rational number lies between \(\dfrac14\) and \(\dfrac12\)?',
      '\(\dfrac14\) আৰু \(\dfrac12\) ৰ মাজত থকা পৰিমেয় সংখ্যা কোনটো?',
      '["\\(\\dfrac38\\)", "\\(\\dfrac18\\)", "\\(\\dfrac58\\)", "\\(\\dfrac34\\)"]'::jsonb,
      '["\\(\\dfrac38\\)", "\\(\\dfrac18\\)", "\\(\\dfrac58\\)", "\\(\\dfrac34\\)"]'::jsonb, 'A', NULL, NULL),
    (9, 'T02', '0.375 written as a fraction in lowest terms is',
      '0.375 ক লঘিষ্ঠ আকাৰৰ ভগ্নাংশত প্ৰকাশ কৰিলে হ’ব',
      '["\\(\\dfrac34\\)", "\\(\\dfrac58\\)", "\\(\\dfrac38\\)", "\\(\\dfrac{37}{100}\\)"]'::jsonb,
      '["\\(\\dfrac34\\)", "\\(\\dfrac58\\)", "\\(\\dfrac38\\)", "\\(\\dfrac{37}{100}\\)"]'::jsonb, 'C', NULL, NULL),
    (10, 'T03', '\(\sqrt{196}=\)',
      '\(\sqrt{196}=\)',
      '["\\(12\\)", "\\(13\\)", "\\(14\\)", "\\(16\\)"]'::jsonb,
      '["\\(12\\)", "\\(13\\)", "\\(14\\)", "\\(16\\)"]'::jsonb, 'C', NULL, NULL),
    (11, 'T03', '\(\sqrt[3]{125}=\)',
      '\(\sqrt[3]{125}=\)',
      '["\\(15\\)", "\\(25\\)", "\\(41\\)", "\\(5\\)"]'::jsonb,
      '["\\(15\\)", "\\(25\\)", "\\(41\\)", "\\(5\\)"]'::jsonb, 'D', NULL, NULL),
    (12, 'T03', '\(2^3\times2^4=\)',
      '\(2^3\times2^4=\)',
      '["\\(2^{12}\\)", "\\(2^7\\)", "\\(4^7\\)", "\\(4^{12}\\)"]'::jsonb,
      '["\\(2^{12}\\)", "\\(2^7\\)", "\\(4^7\\)", "\\(4^{12}\\)"]'::jsonb, 'B', NULL, NULL),
    (13, 'T03', '\(5^0+3^{-2}=\)',
      '\(5^0+3^{-2}=\)',
      '["\\(\\dfrac{10}9\\)", "\\(-6\\)", "\\(9\\)", "\\(\\dfrac19\\)"]'::jsonb,
      '["\\(\\dfrac{10}9\\)", "\\(-6\\)", "\\(9\\)", "\\(\\dfrac19\\)"]'::jsonb, 'A', NULL, NULL),
    (14, 'T04', '25% of 480 is',
      '480 ৰ 25% হ’ল',
      '["\\(100\\)", "\\(115\\)", "\\(125\\)", "\\(120\\)"]'::jsonb,
      '["\\(100\\)", "\\(115\\)", "\\(125\\)", "\\(120\\)"]'::jsonb, 'D', NULL, NULL),
    (15, 'T04', 'An article bought for Rs. 500 is sold for Rs. 600. The profit per cent is',
      '500 টকাত কিনা বস্তু এটা 600 টকাত বিক্ৰী কৰা হ’ল। শতকৰা লাভ হ’ল',
      '["\\(16\\frac23\\%\\)", "20%", "10%", "100%"]'::jsonb,
      '["\\(16\\frac23\\%\\)", "20%", "10%", "100%"]'::jsonb, 'B', NULL, NULL),
    (16, 'T04', 'The simple interest on Rs. 2000 at 5% per year for 3 years is',
      'বছৰি 5% হাৰত 2000 টকাৰ 3 বছৰৰ সৰল সুত হ’ল',
      '["Rs. 100", "Rs. 200", "Rs. 300", "Rs. 2300"]'::jsonb,
      '["100 টকা", "200 টকা", "300 টকা", "2300 টকা"]'::jsonb, 'C', NULL, NULL),
    (17, 'T05', '\(5x+3x-2x=\)',
      '\(5x+3x-2x=\)',
      '["\\(10x\\)", "\\(6x\\)", "\\(6x^3\\)", "\\(8x\\)"]'::jsonb,
      '["\\(10x\\)", "\\(6x\\)", "\\(6x^3\\)", "\\(8x\\)"]'::jsonb, 'B', NULL, NULL),
    (18, 'T05', 'The value of \(3x^2-2x+1\) when \(x=-2\) is',
      '\(x=-2\) হ’লে \(3x^2-2x+1\) ৰ মান হ’ল',
      '["\\(9\\)", "\\(-7\\)", "\\(17\\)", "\\(13\\)"]'::jsonb,
      '["\\(9\\)", "\\(-7\\)", "\\(17\\)", "\\(13\\)"]'::jsonb, 'C', NULL, NULL),
    (19, 'T05', '\((x+3)(x-3)=\)',
      '\((x+3)(x-3)=\)',
      '["\\(x^2+9\\)", "\\(x^2-6x+9\\)", "\\(x^2-6\\)", "\\(x^2-9\\)"]'::jsonb,
      '["\\(x^2+9\\)", "\\(x^2-6x+9\\)", "\\(x^2-6\\)", "\\(x^2-9\\)"]'::jsonb, 'D', NULL, NULL),
    (20, 'T05', '\((2a+b)^2=\)',
      '\((2a+b)^2=\)',
      '["\\(4a^2+4ab+b^2\\)", "\\(4a^2+b^2\\)", "\\(2a^2+4ab+b^2\\)", "\\(4a^2+2ab+b^2\\)"]'::jsonb,
      '["\\(4a^2+4ab+b^2\\)", "\\(4a^2+b^2\\)", "\\(2a^2+4ab+b^2\\)", "\\(4a^2+2ab+b^2\\)"]'::jsonb, 'A', NULL, NULL),
    (21, 'T05', 'Using a suitable identity, \(103\times97=\)',
      'উপযুক্ত অভেদ ব্যৱহাৰ কৰিলে, \(103\times97=\)',
      '["\\(10009\\)", "\\(9901\\)", "\\(9991\\)", "\\(9981\\)"]'::jsonb,
      '["\\(10009\\)", "\\(9901\\)", "\\(9991\\)", "\\(9981\\)"]'::jsonb, 'C', NULL, NULL),
    (22, 'T05', 'The factors of \(x^2+5x+6\) are',
      '\(x^2+5x+6\) ৰ উৎপাদকবোৰ হ’ল',
      '["\\((x+1)(x+6)\\)", "\\((x-2)(x-3)\\)", "\\((x+5)(x+1)\\)", "\\((x+2)(x+3)\\)"]'::jsonb,
      '["\\((x+1)(x+6)\\)", "\\((x-2)(x-3)\\)", "\\((x+5)(x+1)\\)", "\\((x+2)(x+3)\\)"]'::jsonb, 'D', NULL, NULL),
    (23, 'T06', 'If \(3x-7=11\), then \(x=\)',
      'যদি \(3x-7=11\), তেন্তে \(x=\)',
      '["\\(6\\)", "\\(\\dfrac43\\)", "\\(-6\\)", "\\(18\\)"]'::jsonb,
      '["\\(6\\)", "\\(\\dfrac43\\)", "\\(-6\\)", "\\(18\\)"]'::jsonb, 'A', NULL, NULL),
    (24, 'T06', 'If \(x\div\dfrac34=8\), then \(x=\)',
      'যদি \(x\div\dfrac34=8\), তেন্তে \(x=\)',
      '["\\(\\dfrac{32}3\\)", "\\(\\dfrac3{32}\\)", "\\(24\\)", "\\(6\\)"]'::jsonb,
      '["\\(\\dfrac{32}3\\)", "\\(\\dfrac3{32}\\)", "\\(24\\)", "\\(6\\)"]'::jsonb, 'D', NULL, NULL),
    (25, 'T06', 'The sum of two consecutive integers is 45. The larger integer is',
      'দুটা ক্ৰমিক অখণ্ড সংখ্যাৰ যোগফল 45। ডাঙৰ সংখ্যাটো হ’ল',
      '["\\(22\\)", "\\(24\\)", "\\(23\\)", "\\(25\\)"]'::jsonb,
      '["\\(22\\)", "\\(24\\)", "\\(23\\)", "\\(25\\)"]'::jsonb, 'C', NULL, NULL),
    (26, 'T07', 'The point \((0,4)\) lies',
      '\((0,4)\) বিন্দুটো আছে',
      '["on the \\(x\\)-axis", "on the \\(y\\)-axis", "at the origin", "in the first quadrant"]'::jsonb,
      '["\\(x\\)-অক্ষত", "\\(y\\)-অক্ষত", "মূলবিন্দুত", "প্ৰথম চোকত"]'::jsonb, 'B', NULL, NULL),
    (27, 'T07', 'To reach the point \((3,2)\) from the origin, we move',
      'মূলবিন্দুৰ পৰা \((3,2)\) বিন্দুলৈ যাবলৈ আমি যাব লাগিব',
      '["3 units right, then 2 units up", "2 units right, then 3 units up", "3 units left, then 2 units up", "3 units up, then 2 units left"]'::jsonb,
      '["3 একক সোঁফালে, তাৰ পিছত 2 একক ওপৰলৈ", "2 একক সোঁফালে, তাৰ পিছত 3 একক ওপৰলৈ", "3 একক বাওঁফালে, তাৰ পিছত 2 একক ওপৰলৈ", "3 একক ওপৰলৈ, তাৰ পিছত 2 একক বাওঁফালে"]'::jsonb, 'A', NULL, NULL),
    (28, 'T08', 'The complement of \(35^\circ\) is',
      '\(35^\circ\) ৰ পূৰক কোণ হ’ল',
      '["\\(145^\\circ\\)", "\\(55^\\circ\\)", "\\(65^\\circ\\)", "\\(325^\\circ\\)"]'::jsonb,
      '["\\(145^\\circ\\)", "\\(55^\\circ\\)", "\\(65^\\circ\\)", "\\(325^\\circ\\)"]'::jsonb, 'B', NULL, NULL),
    (29, 'T08', 'The two angles of a linear pair are in the ratio \(2:3\). The smaller angle is',
      'ৰৈখিক যোৰ কোণ দুটাৰ অনুপাত \(2:3\)। সৰু কোণটো হ’ল',
      '["\\(36^\\circ\\)", "\\(108^\\circ\\)", "\\(72^\\circ\\)", "\\(90^\\circ\\)"]'::jsonb,
      '["\\(36^\\circ\\)", "\\(108^\\circ\\)", "\\(72^\\circ\\)", "\\(90^\\circ\\)"]'::jsonb, 'C', NULL, NULL),
    (30, 'T08', 'Two lines intersect as shown. The vertically opposite angles \(a\) and \(c\) are always',
      'চিত্ৰত দুডাল ৰেখাই কটাকটি কৰিছে। বিপ্ৰতীপ কোণ \(a\) আৰু \(c\) সদায়',
      '["supplementary", "complementary", "unequal", "equal"]'::jsonb,
      '["সম্পূৰক", "পূৰক", "অসমান", "সমান"]'::jsonb, 'D', 'ix_q30_en.png', 'ix_q30_as.png'),
    (31, 'T08', 'In the figure, \(AB\parallel CD\). The value of \(x\) is',
      'চিত্ৰত \(AB\parallel CD\)। \(x\) ৰ মান হ’ল',
      '["\\(110^\\circ\\)", "\\(70^\\circ\\)", "\\(20^\\circ\\)", "\\(290^\\circ\\)"]'::jsonb,
      '["\\(110^\\circ\\)", "\\(70^\\circ\\)", "\\(20^\\circ\\)", "\\(290^\\circ\\)"]'::jsonb, 'A', 'ix_q31_en.png', 'ix_q31_as.png'),
    (32, 'T09', 'In the triangle shown, the value of \(x\) is',
      'চিত্ৰৰ ত্ৰিভুজটোত \(x\) ৰ মান হ’ল',
      '["\\(80^\\circ\\)", "\\(70^\\circ\\)", "\\(110^\\circ\\)", "\\(60^\\circ\\)"]'::jsonb,
      '["\\(80^\\circ\\)", "\\(70^\\circ\\)", "\\(110^\\circ\\)", "\\(60^\\circ\\)"]'::jsonb, 'B', 'ix_q32_en.png', 'ix_q32_as.png'),
    (33, 'T09', 'In the figure, the value of the exterior angle \(x\) is',
      'চিত্ৰত বহিঃকোণ \(x\) ৰ মান হ’ল',
      '["\\(70^\\circ\\)", "\\(100^\\circ\\)", "\\(110^\\circ\\)", "\\(135^\\circ\\)"]'::jsonb,
      '["\\(70^\\circ\\)", "\\(100^\\circ\\)", "\\(110^\\circ\\)", "\\(135^\\circ\\)"]'::jsonb, 'C', 'ix_q33_en.png', 'ix_q33_as.png'),
    (34, 'T09', 'In the right-angled triangle shown, the length of the hypotenuse is',
      'চিত্ৰৰ সমকোণী ত্ৰিভুজটোৰ অতিভুজৰ দৈৰ্ঘ্য হ’ল',
      '["14 cm", "12 cm", "48 cm", "10 cm"]'::jsonb,
      '["14 চে.মি.", "12 চে.মি.", "48 চে.মি.", "10 চে.মি."]'::jsonb, 'D', 'ix_q34_en.png', 'ix_q34_as.png'),
    (35, 'T09', 'Which of these is not a test for congruence of triangles?',
      'তলৰ কোনটো ত্ৰিভুজৰ সৰ্বসমতাৰ চৰ্ত নহয়?',
      '["SSS", "SAS", "AAA", "ASA"]'::jsonb,
      '["SSS", "SAS", "AAA", "ASA"]'::jsonb, 'C', NULL, NULL),
    (36, 'T10', 'The sum of the interior angles of a quadrilateral is',
      'চতুৰ্ভুজৰ অন্তঃকোণবোৰৰ সমষ্টি হ’ল',
      '["\\(360^\\circ\\)", "\\(180^\\circ\\)", "\\(540^\\circ\\)", "\\(270^\\circ\\)"]'::jsonb,
      '["\\(360^\\circ\\)", "\\(180^\\circ\\)", "\\(540^\\circ\\)", "\\(270^\\circ\\)"]'::jsonb, 'A', NULL, NULL),
    (37, 'T10', 'In the parallelogram shown, the value of \(x\) is',
      'চিত্ৰৰ সামান্তৰিকটোত \(x\) ৰ মান হ’ল',
      '["\\(75^\\circ\\)", "\\(105^\\circ\\)", "\\(15^\\circ\\)", "\\(285^\\circ\\)"]'::jsonb,
      '["\\(75^\\circ\\)", "\\(105^\\circ\\)", "\\(15^\\circ\\)", "\\(285^\\circ\\)"]'::jsonb, 'B', 'ix_q37_en.png', 'ix_q37_as.png'),
    (38, 'T10', 'The longest chord of a circle is its',
      'বৃত্তৰ আটাইতকৈ দীঘল জ্যাডাল হ’ল ইয়াৰ',
      '["radius", "arc", "diameter", "sector"]'::jsonb,
      '["ব্যাসাৰ্ধ", "বৃত্তচাপ", "ব্যাস", "বৃত্তকলা"]'::jsonb, 'C', NULL, NULL),
    (39, 'T11', 'The perimeter of the rectangle shown is',
      'চিত্ৰৰ আয়তটোৰ পৰিসীমা হ’ল',
      '["96 cm", "20 cm", "32 cm", "40 cm"]'::jsonb,
      '["96 চে.মি.", "20 চে.মি.", "32 চে.মি.", "40 চে.মি."]'::jsonb, 'D', 'ix_q39_en.png', 'ix_q39_as.png'),
    (40, 'T11', 'The perimeter of a square is 36 cm. Its area is',
      'এটা বৰ্গৰ পৰিসীমা 36 চে.মি.। ইয়াৰ কালি হ’ল',
      '["81 cm\\(^2\\)", "36 cm\\(^2\\)", "144 cm\\(^2\\)", "72 cm\\(^2\\)"]'::jsonb,
      '["81 চে.মি.\\(^2\\)", "36 চে.মি.\\(^2\\)", "144 চে.মি.\\(^2\\)", "72 চে.মি.\\(^2\\)"]'::jsonb, 'A', NULL, NULL),
    (41, 'T11', 'The area of the triangle shown is',
      'চিত্ৰৰ ত্ৰিভুজটোৰ কালি হ’ল',
      '["60 cm\\(^2\\)", "30 cm\\(^2\\)", "16 cm\\(^2\\)", "32 cm\\(^2\\)"]'::jsonb,
      '["60 চে.মি.\\(^2\\)", "30 চে.মি.\\(^2\\)", "16 চে.মি.\\(^2\\)", "32 চে.মি.\\(^2\\)"]'::jsonb, 'B', 'ix_q41_en.png', 'ix_q41_as.png'),
    (42, 'T11', 'The area of the parallelogram shown is 48 cm\(^2\). Its height \(h\) is',
      'চিত্ৰৰ সামান্তৰিকটোৰ কালি 48 চে.মি.\(^2\)। ইয়াৰ উচ্চতা \(h\) হ’ল',
      '["40 cm", "12 cm", "6 cm", "384 cm"]'::jsonb,
      '["40 চে.মি.", "12 চে.মি.", "6 চে.মি.", "384 চে.মি."]'::jsonb, 'C', 'ix_q42_en.png', 'ix_q42_as.png'),
    (43, 'T11', 'The circumference of the circle shown is',
      'চিত্ৰৰ বৃত্তটোৰ পৰিধি হ’ল',
      '["44 cm", "154 cm", "22 cm", "49 cm"]'::jsonb,
      '["44 চে.মি.", "154 চে.মি.", "22 চে.মি.", "49 চে.মি."]'::jsonb, 'A', 'ix_q43_en.png', 'ix_q43_as.png'),
    (44, 'T11', 'The area of the circle shown, of diameter 14 cm, is',
      'চিত্ৰৰ 14 চে.মি. ব্যাসৰ বৃত্তটোৰ কালি হ’ল',
      '["616 cm\\(^2\\)", "44 cm\\(^2\\)", "88 cm\\(^2\\)", "154 cm\\(^2\\)"]'::jsonb,
      '["616 চে.মি.\\(^2\\)", "44 চে.মি.\\(^2\\)", "88 চে.মি.\\(^2\\)", "154 চে.মি.\\(^2\\)"]'::jsonb, 'D', 'ix_q44_en.png', 'ix_q44_as.png'),
    (45, 'T11', 'The volume of the cuboid shown is',
      'চিত্ৰৰ আয়তীয় ঘনকটোৰ আয়তন হ’ল',
      '["12 cm\\(^3\\)", "94 cm\\(^3\\)", "60 cm\\(^3\\)", "47 cm\\(^3\\)"]'::jsonb,
      '["12 চে.মি.\\(^3\\)", "94 চে.মি.\\(^3\\)", "60 চে.মি.\\(^3\\)", "47 চে.মি.\\(^3\\)"]'::jsonb, 'C', 'ix_q45_en.png', 'ix_q45_as.png'),
    (46, 'T11', 'The volume of the cylinder shown is',
      'চিত্ৰৰ বেলন (চুঙা)টোৰ আয়তন হ’ল',
      '["440 cm\\(^3\\)", "1540 cm\\(^3\\)", "154 cm\\(^3\\)", "2200 cm\\(^3\\)"]'::jsonb,
      '["440 চে.মি.\\(^3\\)", "1540 চে.মি.\\(^3\\)", "154 চে.মি.\\(^3\\)", "2200 চে.মি.\\(^3\\)"]'::jsonb, 'B', 'ix_q46_en.png', 'ix_q46_as.png'),
    (47, 'T12', 'The mean of 4, 8, 6, 10 and 12 is',
      '4, 8, 6, 10 আৰু 12 ৰ মাধ্য হ’ল',
      '["\\(8\\)", "\\(6\\)", "\\(10\\)", "\\(40\\)"]'::jsonb,
      '["\\(8\\)", "\\(6\\)", "\\(10\\)", "\\(40\\)"]'::jsonb, 'A', NULL, NULL),
    (48, 'T12', 'The median of 7, 3, 9, 5 and 11 is',
      '7, 3, 9, 5 আৰু 11 ৰ মধ্যমা হ’ল',
      '["\\(9\\)", "\\(5\\)", "\\(8\\)", "\\(7\\)"]'::jsonb,
      '["\\(9\\)", "\\(5\\)", "\\(8\\)", "\\(7\\)"]'::jsonb, 'D', NULL, NULL),
    (49, 'T12', 'The mode of 2, 4, 4, 5, 4, 6, 2 is',
      '2, 4, 4, 5, 4, 6, 2 ৰ বহুলক হ’ল',
      '["\\(2\\)", "\\(4\\)", "\\(5\\)", "\\(6\\)"]'::jsonb,
      '["\\(2\\)", "\\(4\\)", "\\(5\\)", "\\(6\\)"]'::jsonb, 'B', NULL, NULL),
    (50, 'T12', 'A die is thrown once. The probability of getting an even number is',
      'এটা লুডুগুটি এবাৰ মৰা হ’ল। যুগ্ম সংখ্যা পোৱাৰ সম্ভাৱিতা হ’ল',
      '["\\(\\dfrac16\\)", "\\(\\dfrac13\\)", "\\(\\dfrac12\\)", "\\(\\dfrac23\\)"]'::jsonb,
      '["\\(\\dfrac16\\)", "\\(\\dfrac13\\)", "\\(\\dfrac12\\)", "\\(\\dfrac23\\)"]'::jsonb, 'C', NULL, NULL),
    (51, 'T02', 'Convert \(2\frac35\) into an improper fraction.',
      '\(2\frac35\) ক অপ্ৰকৃত ভগ্নাংশলৈ পৰিৱৰ্তন কৰা।',
      '["\\(\\dfrac{11}5\\)", "\\(\\dfrac{13}5\\)", "\\(\\dfrac65\\)", "\\(\\dfrac{23}5\\)"]'::jsonb,
      '["\\(\\dfrac{11}5\\)", "\\(\\dfrac{13}5\\)", "\\(\\dfrac65\\)", "\\(\\dfrac{23}5\\)"]'::jsonb, 'B', NULL, NULL),
    (52, 'T02', 'Convert \(\dfrac{17}4\) into a mixed fraction.',
      '\(\dfrac{17}4\) ক মিশ্ৰ ভগ্নাংশলৈ পৰিৱৰ্তন কৰা।',
      '["\\(3\\frac14\\)", "\\(4\\frac34\\)", "\\(4\\frac14\\)", "\\(1\\frac74\\)"]'::jsonb,
      '["\\(3\\frac14\\)", "\\(4\\frac34\\)", "\\(4\\frac14\\)", "\\(1\\frac74\\)"]'::jsonb, 'C', NULL, NULL),
    (53, 'T02', '\(\dfrac34\div\dfrac25=\)',
      '\(\dfrac34\div\dfrac25=\)',
      '["\\(\\dfrac3{10}\\)", "\\(1\\frac78\\)", "\\(\\dfrac8{15}\\)", "\\(1\\frac18\\)"]'::jsonb,
      '["\\(\\dfrac3{10}\\)", "\\(1\\frac78\\)", "\\(\\dfrac8{15}\\)", "\\(1\\frac18\\)"]'::jsonb, 'B', NULL, NULL),
    (54, 'T02', '\(2\frac45+1\frac35=\)',
      '\(2\frac45+1\frac35=\)',
      '["\\(3\\frac7{10}\\)", "\\(3\\frac25\\)", "\\(4\\frac15\\)", "\\(4\\frac25\\)"]'::jsonb,
      '["\\(3\\frac7{10}\\)", "\\(3\\frac25\\)", "\\(4\\frac15\\)", "\\(4\\frac25\\)"]'::jsonb, 'D', NULL, NULL),
    (55, 'T02', '\(6\div\dfrac23=\)',
      '\(6\div\dfrac23=\)',
      '["\\(4\\)", "\\(\\dfrac19\\)", "\\(9\\)", "\\(12\\)"]'::jsonb,
      '["\\(4\\)", "\\(\\dfrac19\\)", "\\(9\\)", "\\(12\\)"]'::jsonb, 'C', NULL, NULL),
    (56, 'T02', '\(1\frac12+2\frac13=\)',
      '\(1\frac12+2\frac13=\)',
      '["\\(3\\frac25\\)", "\\(3\\frac16\\)", "\\(3\\frac56\\)", "\\(4\\frac16\\)"]'::jsonb,
      '["\\(3\\frac25\\)", "\\(3\\frac16\\)", "\\(3\\frac56\\)", "\\(4\\frac16\\)"]'::jsonb, 'C', NULL, NULL),
    (57, 'T02', '\(\dfrac23\times\dfrac9{10}=\)',
      '\(\dfrac23\times\dfrac9{10}=\)',
      '["\\(\\dfrac35\\)", "\\(\\dfrac{11}{13}\\)", "\\(\\dfrac{20}{27}\\)", "\\(\\dfrac{18}{13}\\)"]'::jsonb,
      '["\\(\\dfrac35\\)", "\\(\\dfrac{11}{13}\\)", "\\(\\dfrac{20}{27}\\)", "\\(\\dfrac{18}{13}\\)"]'::jsonb, 'A', NULL, NULL),
    (58, 'T02', '\(2\frac14\div1\frac12=\)',
      '\(2\frac14\div1\frac12=\)',
      '["\\(1\\frac12\\)", "\\(3\\frac38\\)", "\\(2\\frac12\\)", "\\(\\dfrac23\\)"]'::jsonb,
      '["\\(1\\frac12\\)", "\\(3\\frac38\\)", "\\(2\\frac12\\)", "\\(\\dfrac23\\)"]'::jsonb, 'A', NULL, NULL),
    (59, 'T06', 'If \(\dfrac x2+\dfrac x3=10\), then \(x=\)',
      'যদি \(\dfrac x2+\dfrac x3=10\), তেন্তে \(x=\)',
      '["\\(10\\)", "\\(25\\)", "\\(12\\)", "\\(50\\)"]'::jsonb,
      '["\\(10\\)", "\\(25\\)", "\\(12\\)", "\\(50\\)"]'::jsonb, 'C', NULL, NULL),
    (60, 'T06', 'If \(\dfrac34\times\dfrac{2x}3=5\), then \(x=\)',
      'যদি \(\dfrac34\times\dfrac{2x}3=5\), তেন্তে \(x=\)',
      '["\\(\\dfrac52\\)", "\\(\\dfrac{15}4\\)", "\\(\\dfrac{20}3\\)", "\\(10\\)"]'::jsonb,
      '["\\(\\dfrac52\\)", "\\(\\dfrac{15}4\\)", "\\(\\dfrac{20}3\\)", "\\(10\\)"]'::jsonb, 'D', NULL, NULL)
  ) AS q(q_no, code, question_en, question_as, options_en, options_as, answer, image_en, image_as)
  JOIN public.pk_topics t ON t.test_id = v_test AND t.code = q.code;
END
$pk$;
