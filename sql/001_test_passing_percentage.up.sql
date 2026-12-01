-- Swadhaar Task 53: pass mark as a percentage of the attempt's total marks.
-- Run on the assessment service database (schema sync is off). Safe to run twice.
-- Tests with passingPercentage NULL keep using passingMarks, so existing tests are unchanged.
ALTER TABLE public."tests"
  ADD COLUMN IF NOT EXISTS "passingPercentage" NUMERIC(5,2) NULL;

ALTER TABLE public."tests"
  DROP CONSTRAINT IF EXISTS "chk_tests_passingPercentage_range";
ALTER TABLE public."tests"
  ADD CONSTRAINT "chk_tests_passingPercentage_range"
  CHECK ("passingPercentage" IS NULL OR ("passingPercentage" >= 0 AND "passingPercentage" <= 100));
