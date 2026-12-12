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

/** A local date for people, e.g. "Sunday, December 13, 2026". Never shifts a day across timezones. */
export function formatLocalDate(
  date: LocalDate,
  style: "long" | "short" = "long",
  locale = "en-US",
): string {
  const options: Intl.DateTimeFormatOptions =
    style === "long"
      ? { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }
      : { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" };
  return new Intl.DateTimeFormat(locale, options).format(new Date(toUtcMs(date)));
}
