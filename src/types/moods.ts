import type { LocalDate, Month } from "@/lib/calendar";

/** One of the member's own moods (GET /api/mood-colors). */
export type MoodColor = {
  id: string;
  label: string;
  /** Uppercase #RRGGBB. */
  color: string;
  position: number;
};

/** A day's mood and note. Either can be empty, not both. */
export type MoodDay = {
  date: LocalDate;
  moodColorId: string | null;
  note: string | null;
};

/** GET /api/moods?month= — the days of a month that have a mood or a note. */
export type MoodMonth = {
  month: Month;
  days: MoodDay[];
};
