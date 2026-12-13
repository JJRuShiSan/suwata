import { create } from "zustand";
import { monthOf, type LocalDate, type Month } from "@/lib/calendar";

/**
 * UI-only: the month on the mood board and the day picked (README → State boundaries).
 * No day is picked until the member clicks one; the day panel appears then.
 */
type MoodState = {
  month: Month | null;
  selected: LocalDate | null;
  openedOn: LocalDate | null;
  /** Show this month on a new day's first visit; keep the member's place the same day. */
  open: (today: LocalDate) => void;
  select: (date: LocalDate) => void;
  showMonth: (month: Month) => void;
};

export const useMoodStore = create<MoodState>()((set) => ({
  month: null,
  selected: null,
  openedOn: null,
  open: (today) => set((s) => (s.openedOn === today ? {} : { openedOn: today, month: monthOf(today), selected: null })),
  select: (date) => set({ selected: date, month: monthOf(date) }),
  showMonth: (month) => set({ month }),
}));
