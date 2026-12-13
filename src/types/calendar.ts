import type { LocalDate, Month } from "@/lib/calendar";

/** One day in a calendar month. Only days with something on them are listed. */
export type CalendarDay = {
  date: LocalDate;
  /** Entries written that day, drafts included. */
  entries: number;
};

/** GET /api/calendar?month= — what's on each day of a month. Moods and tasks join later. */
export type CalendarMonth = {
  month: Month;
  days: CalendarDay[];
};
