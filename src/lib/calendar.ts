import { formatInTimeZone } from "date-fns-tz";

/**
 * All date math for Suwata lives here. Pure functions, no I/O, tested in calendar.test.ts.
 *
 * A "local date" is a plain calendar day string `YYYY-MM-DD` in the user's timezone
 * (users.timezone). It is what entries, moods and routine checks store as `local_date`.
 * Local-date arithmetic is done in UTC, so the machine's own timezone and DST never matter.
 */

export type LocalDate = string;

const LOCAL_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** True if `timeZone` is an IANA name this runtime knows, e.g. "Asia/Manila" or "UTC". */
export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

function assertTimeZone(timeZone: string): void {
  if (!isValidTimeZone(timeZone)) throw new RangeError(`Unknown time zone: ${timeZone}`);
}

/** True if `value` is a real calendar day in `YYYY-MM-DD` form (so "2026-02-30" is false). */
export function isLocalDate(value: string): value is LocalDate {
  const m = LOCAL_DATE_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

function assertLocalDate(value: string): void {
  if (!isLocalDate(value)) throw new RangeError(`Not a valid local date: ${value}`);
}

/** The local date of an instant in a timezone. A 1:30 AM entry in Manila lands on Manila's day. */
export function toLocalDate(instant: Date, timeZone: string): LocalDate {
  assertTimeZone(timeZone);
  if (Number.isNaN(instant.getTime())) throw new RangeError("Invalid date");
  return formatInTimeZone(instant, timeZone, "yyyy-MM-dd");
}

/** Today's local date in a timezone. `now` is injectable for tests. */
export function todayIn(timeZone: string, now: Date = new Date()): LocalDate {
  return toLocalDate(now, timeZone);
}

function toUtcMs(date: LocalDate): number {
  assertLocalDate(date);
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtcMs(ms: number): LocalDate {
  return new Date(ms).toISOString().slice(0, 10);
}

/** `date` plus `days` (negative to go back). */
export function addDays(date: LocalDate, days: number): LocalDate {
  if (!Number.isInteger(days)) throw new RangeError(`days must be an integer: ${days}`);
  return fromUtcMs(toUtcMs(date) + days * MS_PER_DAY);
}

/** Whole days from `from` to `to`. Positive when `to` is later. */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY);
}

/** -1, 0 or 1; usable as an Array.sort comparator. */
export function compareLocalDates(a: LocalDate, b: LocalDate): -1 | 0 | 1 {
  assertLocalDate(a);
  assertLocalDate(b);
  return a < b ? -1 : a > b ? 1 : 0;
}

/** First and last local date of the month containing `date`. */
export function monthBounds(date: LocalDate): { start: LocalDate; end: LocalDate } {
  assertLocalDate(date);
  const [y, m] = date.split("-").map(Number);
  return {
    start: fromUtcMs(Date.UTC(y, m - 1, 1)),
    end: fromUtcMs(Date.UTC(y, m, 0)),
  };
}

/** Day of week, 0 = Sunday … 6 = Saturday. */
export function dayOfWeek(date: LocalDate): number {
  return new Date(toUtcMs(date)).getUTCDay();
}

const DATE_STYLES = {
  long: { weekday: "long", month: "long", day: "numeric", year: "numeric" }, // Sunday, December 13, 2026
  short: { month: "short", day: "numeric", year: "numeric" }, // Dec 13, 2026
  date: { month: "long", day: "numeric", year: "numeric" }, // December 13, 2026
  weekday: { weekday: "long" }, // Sunday
  day: { weekday: "short", month: "short", day: "numeric" }, // Sun, Dec 13
  weekdayDate: { weekday: "long", month: "long", day: "numeric" }, // Sunday, December 13
} satisfies Record<string, Intl.DateTimeFormatOptions>;

/** A local date for people, e.g. "Sunday, December 13, 2026". Never shifts a day across timezones. */
export function formatLocalDate(
  date: LocalDate,
  style: keyof typeof DATE_STYLES = "long",
  locale = "en-US",
): string {
  const options: Intl.DateTimeFormatOptions = { ...DATE_STYLES[style], timeZone: "UTC" };
  return new Intl.DateTimeFormat(locale, options).format(new Date(toUtcMs(date)));
}

/** A calendar month as `YYYY-MM`, e.g. "2026-12". */
export type Month = string;

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** True if `value` is a month in `YYYY-MM` form. */
export function isMonth(value: string): value is Month {
  return MONTH_RE.test(value);
}

function assertMonth(value: string): void {
  if (!isMonth(value)) throw new RangeError(`Not a valid month: ${value}`);
}

/** The month a local date falls in. */
export function monthOf(date: LocalDate): Month {
  assertLocalDate(date);
  return date.slice(0, 7);
}

/** `month` plus `months` (negative to go back). */
export function addMonths(month: Month, months: number): Month {
  assertMonth(month);
  if (!Number.isInteger(months)) throw new RangeError(`months must be an integer: ${months}`);
  const [y, m] = month.split("-").map(Number);
  return fromUtcMs(Date.UTC(y, m - 1 + months, 1)).slice(0, 7);
}

/** "December 2026". */
export function formatMonth(month: Month, locale = "en-US"): string {
  assertMonth(month);
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(toUtcMs(`${month}-01`)),
  );
}

/**
 * The weeks shown for a month, Sunday first. Days from the months either side fill the
 * first and last weeks, so every week has seven days (4–6 weeks in all).
 */
export function monthGrid(month: Month): LocalDate[][] {
  assertMonth(month);
  const { start, end } = monthBounds(`${month}-01`);
  const first = addDays(start, -dayOfWeek(start));
  const last = addDays(end, 6 - dayOfWeek(end));
  const weeks: LocalDate[][] = [];
  for (let day = first; compareLocalDates(day, last) <= 0; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  }
  return weeks;
}

/**
 * Keyboard moves in a date grid (WAI-ARIA grid pattern): arrows move a day or a week,
 * Home/End go to the start/end of the week, PageUp/PageDown move a month (kept to the
 * month's last day when needed). Returns null for any other key.
 */
export function moveInCalendar(key: string, date: LocalDate): LocalDate | null {
  switch (key) {
    case "ArrowLeft":
      return addDays(date, -1);
    case "ArrowRight":
      return addDays(date, 1);
    case "ArrowUp":
      return addDays(date, -7);
    case "ArrowDown":
      return addDays(date, 7);
    case "Home":
      return addDays(date, -dayOfWeek(date));
    case "End":
      return addDays(date, 6 - dayOfWeek(date));
    case "PageUp":
    case "PageDown": {
      const month = addMonths(monthOf(date), key === "PageUp" ? -1 : 1);
      const lastDay = monthBounds(`${month}-01`).end;
      const day = `${month}-${date.slice(8)}`;
      return isLocalDate(day) ? day : lastDay;
    }
    default:
      return null;
  }
}
