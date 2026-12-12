import { daysBetween, type LocalDate } from "./calendar";

/**
 * The Home quote banner: one line per day, the same for everyone on that day.
 * Written for Suwata, so no attribution is needed. Pure; tested in quotes.test.ts.
 */
export const QUOTES: readonly string[] = [
  "Write it down. It gets lighter on the page.",
  "You don't need a good day to write a true one.",
  "Small notes make a long memory.",
  "Begin where you are. A single line counts.",
  "Some days are for big plans. Some are for one kind sentence to yourself.",
  "Name the feeling, and it loosens its grip a little.",
  "Rest is part of the work.",
  "Today's page doesn't have to be finished to be worth keeping.",
  "Notice one thing that went right, however small.",
  "Slow is still moving.",
  "Be as patient with yourself as you would be with a friend.",
  "What you write today, you'll be glad to read later.",
  "Not every thought needs an answer. Some just need a place to land.",
  "You are allowed to start again, as many times as you need.",
];

const EPOCH: LocalDate = "2026-01-01";

/** The quote for a local day. Days before the epoch still get a valid quote. */
export function quoteFor(date: LocalDate): string {
  const n = QUOTES.length;
  const index = ((daysBetween(EPOCH, date) % n) + n) % n;
  return QUOTES[index];
}
