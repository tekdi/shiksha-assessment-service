-- Rollback for 001_test_passing_percentage.up.sql. Tests fall back to passingMarks.
ALTER TABLE public."tests" DROP CONSTRAINT IF EXISTS "chk_tests_passingPercentage_range";
ALTER TABLE public."tests" DROP COLUMN IF EXISTS "passingPercentage";
