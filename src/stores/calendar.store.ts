import { create } from "zustand";
import { monthOf, type LocalDate, type Month } from "@/lib/calendar";

/**
 * UI-only: the month on screen and the selected day (README → State boundaries).
 * Both start empty and are set to today once the member's timezone is known.
 */
type CalendarState = {
  month: Month | null;
  selected: LocalDate | null;
  /** The day the calendar was opened on; a visit on a later day starts on that day. */
  openedOn: LocalDate | null;
  /** Start on today, unless already opened today (then keep where the member was). */
  open: (today: LocalDate) => void;
  /** Select a day; the grid follows it to its month. */
  select: (date: LocalDate) => void;
  showMonth: (month: Month) => void;
};

export const useCalendarStore = create<CalendarState>()((set) => ({
  month: null,
  selected: null,
  openedOn: null,
  open: (today) =>
    set((s) => (s.openedOn === today ? {} : { openedOn: today, selected: today, month: monthOf(today) })),
  select: (date) => set({ selected: date, month: monthOf(date) }),
  showMonth: (month) => set({ month }),
}));
