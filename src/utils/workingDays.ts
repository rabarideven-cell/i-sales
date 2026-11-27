/**
 * UK Working-Day Scheduler & Calendar Engine
 * Complies with Section 7 of DigizieFM Specification:
 * - Working days: Monday to Friday
 * - Excludes Saturday and Sunday
 * - Supports official UK Bank Holidays (England and Wales)
 * - Timezone: Europe/London
 * - Standard Cadence: Day 0 (Initial), Day 3-4 (Follow-up 1), Day 5-6 (Follow-up 2), Day 8-10 (Follow-up 3)
 */

// Known UK Bank Holidays (England & Wales) for 2025, 2026, 2027
const UK_BANK_HOLIDAYS = new Set([
  // 2025
  '2025-01-01', // New Year's Day
  '2025-04-18', // Good Friday
  '2025-04-21', // Easter Monday
  '2025-05-05', // Early May Bank Holiday
  '2025-05-26', // Spring Bank Holiday
  '2025-08-25', // Summer Bank Holiday
  '2025-12-25', // Christmas Day
  '2025-12-26', // Boxing Day

  // 2026
  '2026-01-01', // New Year's Day
  '2026-04-03', // Good Friday
  '2026-04-06', // Easter Monday
  '2026-05-04', // Early May Bank Holiday
  '2026-05-25', // Spring Bank Holiday
  '2026-08-31', // Summer Bank Holiday
  '2026-12-25', // Christmas Day
  '2026-12-28', // Boxing Day (substitute)

  // 2027
  '2027-01-01', // New Year's Day
  '2027-03-26', // Good Friday
  '2027-03-29', // Easter Monday
  '2027-05-03', // Early May Bank Holiday
  '2027-05-31', // Spring Bank Holiday
  '2027-08-30', // Summer Bank Holiday
  '2027-12-27', // Christmas Day (substitute)
  '2027-12-28', // Boxing Day (substitute)
]);

/**
 * Checks if a given date string (YYYY-MM-DD) is a UK working day (Mon-Fri and not a bank holiday)
 */
export function isUkWorkingDay(dateStr: string, excludeBankHolidays: boolean = true): boolean {
  const d = new Date(dateStr + 'T12:00:00Z');
  const dayOfWeek = d.getUTCDay();
  // 0 = Sunday, 6 = Saturday
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return false;
  }
  if (excludeBankHolidays && UK_BANK_HOLIDAYS.has(dateStr)) {
    return false;
  }
  return true;
}

/**
 * Adds N UK business days to a starting date, skipping weekends and optional UK bank holidays
 */
export function addWorkingDays(
  startDateStr: string,
  businessDaysToAdd: number,
  excludeBankHolidays: boolean = true
): string {
  let current = new Date(startDateStr + 'T12:00:00Z');
  let added = 0;

  while (added < businessDaysToAdd) {
    current.setUTCDate(current.getUTCDate() + 1);
    const dateStr = current.toISOString().split('T')[0];
    if (isUkWorkingDay(dateStr, excludeBankHolidays)) {
      added++;
    }
  }

  return current.toISOString().split('T')[0];
}

/**
 * Computes scheduled follow-up dates based on initial dispatch date
 * Default intervals:
 * - Follow-up 1: Day 3 (configurable 3-4 working days)
 * - Follow-up 2: Day 6 (configurable 5-6 working days)
 * - Follow-up 3: Day 9 (configurable 8-10 working days)
 */
export function computeFollowUpCadenceDates(
  initialDispatchDate: string,
  options: {
    step1WorkingDays?: number;
    step2WorkingDays?: number;
    step3WorkingDays?: number;
    excludeBankHolidays?: boolean;
  } = {}
) {
  const step1Days = options.step1WorkingDays ?? 3;
  const step2Days = options.step2WorkingDays ?? 6;
  const step3Days = options.step3WorkingDays ?? 9;
  const excludeHolidays = options.excludeBankHolidays ?? true;

  const dispatchDate = initialDispatchDate.split('T')[0];
  const followUp1 = addWorkingDays(dispatchDate, step1Days, excludeHolidays);
  const followUp2 = addWorkingDays(dispatchDate, step2Days, excludeHolidays);
  const followUp3 = addWorkingDays(dispatchDate, step3Days, excludeHolidays);

  return {
    dispatchDate,
    followUp1Date: followUp1,
    followUp2Date: followUp2,
    followUp3Date: followUp3,
  };
}

/**
 * Formats a date string for British English display: e.g. "Thu 12 Nov 2026"
 */
export function formatUkDate(dateStr: string): string {
  if (!dateStr) return 'Not Scheduled';
  try {
    const d = new Date(dateStr.includes('T') ? dateStr : dateStr + 'T12:00:00Z');
    return d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch (e) {
    return dateStr;
  }
}
