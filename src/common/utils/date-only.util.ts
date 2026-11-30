/** Calendar date without time or timezone, e.g. 2026-11-27. */
export const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Stored answer for a `date` question. Always year-first so values sort and compare as strings:
 * - day granularity:   YYYY-MM-DD
 * - month granularity: YYYY-MM
 * - year granularity:  YYYY
 */
export const DATE_ANSWER_REGEX = /^\d{4}(-\d{2}(-\d{2})?)?$/;

export type DateGranularity = 'day' | 'month' | 'year';

/**
 * Display formats an admin can choose for a `date` question (params.dateFormat).
 * Tokens: DD = day, MM = month number, YYYY = year.
 * The format decides what the learner picks (granularity) and how the answer is shown;
 * the stored answer is always the year-first form above.
 */
export const DATE_QUESTION_FORMATS: Readonly<Record<string, DateGranularity>> = {
  'DD/MM/YYYY': 'day',
  'MM/YYYY': 'month',
  YYYY: 'year',
};

export const DATE_QUESTION_FORMAT_VALUES = Object.keys(DATE_QUESTION_FORMATS);

/** Used when a `date` question has no (or an unknown) params.dateFormat. */
export const DEFAULT_DATE_QUESTION_FORMAT = 'DD/MM/YYYY';

const ANSWER_LENGTH: Record<DateGranularity, number> = { day: 10, month: 7, year: 4 };

export function getDateGranularity(format?: string | null): DateGranularity {
  return DATE_QUESTION_FORMATS[format ?? ''] ?? DATE_QUESTION_FORMATS[DEFAULT_DATE_QUESTION_FORMAT];
}

/** True when `value` is YYYY-MM-DD and a real calendar date (rejects 2026-02-30, 2026-13-01). */
export function isValidDateOnly(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_ONLY_REGEX.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** True when `value` is a valid stored answer for the given granularity (YYYY-MM-DD, YYYY-MM or YYYY). */
export function isValidDateAnswer(value: unknown, granularity: DateGranularity): value is string {
  if (typeof value !== 'string' || value.length !== ANSWER_LENGTH[granularity]) return false;
  if (granularity === 'day') return isValidDateOnly(value);
  if (granularity === 'month') {
    if (!/^\d{4}-\d{2}$/.test(value)) return false;
    const m = Number(value.slice(5, 7));
    return m >= 1 && m <= 12;
  }
  return /^\d{4}$/.test(value);
}

/**
 * Formats a stored answer (YYYY[-MM[-DD]]) with the question's display format.
 * Returns the stored value unchanged if it cannot be parsed.
 */
export function formatDateAnswer(value: string, format?: string | null): string {
  if (typeof value !== 'string' || !DATE_ANSWER_REGEX.test(value)) return value;
  const [yyyy, mm, dd] = value.split('-');
  const fmt = format && DATE_QUESTION_FORMATS[format] ? format : DEFAULT_DATE_QUESTION_FORMAT;
  return fmt.replace(/YYYY|MM|DD/g, (token) => {
    switch (token) {
      case 'YYYY':
        return yyyy;
      case 'MM':
        return mm ?? '';
      case 'DD':
        return dd ?? '';
      default:
        return token;
    }
  });
}
