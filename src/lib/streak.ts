import { addDays, compareLocalDates, type LocalDate } from "./calendar";

/**
 * Writing streak: how many days in a row, ending today, have at least one entry.
 * A streak is still alive if the last entry was yesterday (today isn't over yet).
 * Pure; `days` may be unsorted and contain duplicates.
 */
export function currentStreak(days: readonly LocalDate[], today: LocalDate): number {
  const written = new Set(days);
  let cursor = written.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (written.has(cursor)) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}

/** True if an entry was written today, so the streak is safe for the day. */
export function wroteToday(days: readonly LocalDate[], today: LocalDate): boolean {
  return days.some((d) => compareLocalDates(d, today) === 0);
}
