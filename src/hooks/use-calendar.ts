"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Month } from "@/lib/calendar";
import type { CalendarMonth } from "@/types/calendar";

export const calendarKeys = {
  all: ["calendar"] as const,
  month: (month: Month) => ["calendar", month] as const,
};

/** What's on each day of a month (entries for now; moods and tasks later). */
export function useCalendarMonth(month: Month | null) {
  return useQuery({
    queryKey: calendarKeys.month(month ?? ""),
    queryFn: ({ signal }) => api.get<CalendarMonth>("/api/calendar", { signal, query: { month: month! } }),
    enabled: month !== null,
  });
}
