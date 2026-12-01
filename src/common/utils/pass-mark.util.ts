/**
 * Pass/fail rule shared by every place that grades an attempt (Swadhaar Task 53).
 *
 * - When the test has passingPercentage, the attempt passes if
 *   score / maxMarks * 100 >= passingPercentage, where maxMarks is the total marks of the
 *   questions in that attempt (so it works whatever the marks per question).
 * - Tests without passingPercentage keep the old rule: score >= passingMarks.
 * - If maxMarks can't be worked out (0), the old rule is used so nothing passes by accident.
 */
export interface PassMarkSettings {
  passingMarks?: number | null;
  passingPercentage?: number | string | null;
}

export function hasPassingPercentage(test: PassMarkSettings): boolean {
  const pct = test.passingPercentage;
  return pct !== null && pct !== undefined && pct !== '' && !Number.isNaN(Number(pct));
}

export function isPassingScore(score: number, test: PassMarkSettings, maxMarks: number): boolean {
  const safeScore = Number(score) || 0;
  if (hasPassingPercentage(test) && Number(maxMarks) > 0) {
    const percentage = (safeScore / Number(maxMarks)) * 100;
    // Small tolerance so 7/10 against 70% isn't failed by floating point error
    return percentage + 1e-9 >= Number(test.passingPercentage);
  }
  return safeScore >= (Number(test.passingMarks) || 0);
}
