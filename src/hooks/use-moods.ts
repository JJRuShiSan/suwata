"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { monthOf, type LocalDate, type Month } from "@/lib/calendar";
import type { MoodColor, MoodDay, MoodMonth } from "@/types/moods";
import type { CreateMoodColorInput, SetMoodDayInput, UpdateMoodColorInput } from "@/validators/moods.validator";

export const moodKeys = {
  colors: ["mood-colors"] as const,
  days: ["moods"] as const,
  month: (month: Month) => ["moods", month] as const,
};

/** The member's own moods (name + colour), in order. */
export function useMoodColors() {
  return useQuery({
    queryKey: moodKeys.colors,
    queryFn: ({ signal }) => api.get<MoodColor[]>("/api/mood-colors", { signal }),
  });
}

export function useCreateMoodColor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMoodColorInput) => api.post<MoodColor>("/api/mood-colors", input),
    onSuccess: (color) => queryClient.setQueryData<MoodColor[]>(moodKeys.colors, (list = []) => [...list, color]),
  });
}

/** Rename or recolour. Optimistic: the calendar shows the new colour straight away. */
export function useUpdateMoodColor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...changes }: UpdateMoodColorInput & { id: string }) =>
      api.patch<MoodColor>(`/api/mood-colors/${id}`, changes),
    onMutate: async ({ id, ...changes }) => {
      await queryClient.cancelQueries({ queryKey: moodKeys.colors });
      const before = queryClient.getQueryData<MoodColor[]>(moodKeys.colors);
      queryClient.setQueryData<MoodColor[]>(moodKeys.colors, (list) =>
        list?.map((c) => (c.id === id ? { ...c, ...changes } : c)),
      );
      return { before };
    },
    onError: (_err, _vars, context) => queryClient.setQueryData(moodKeys.colors, context?.before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: moodKeys.colors }),
  });
}

/** Remove a mood; its days lose their colour (notes stay). */
export function useDeleteMoodColor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/mood-colors/${id}`),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: moodKeys.colors }),
        queryClient.invalidateQueries({ queryKey: moodKeys.days }),
      ]),
  });
}

/** The days of a month with a mood or a note. */
export function useMoodMonth(month: Month | null) {
  return useQuery({
    queryKey: moodKeys.month(month ?? ""),
    queryFn: ({ signal }) => api.get<MoodMonth>("/api/moods", { signal, query: { month: month! } }),
    enabled: month !== null,
  });
}

/** The month's days with one day changed: set, updated, or removed when emptied. */
export function withMoodDay(days: readonly MoodDay[], date: LocalDate, changes: SetMoodDayInput): MoodDay[] {
  const current = days.find((d) => d.date === date) ?? { date, moodColorId: null, note: null };
  const next: MoodDay = {
    date,
    moodColorId: changes.moodColorId === undefined ? current.moodColorId : changes.moodColorId,
    note: changes.note === undefined ? current.note : changes.note?.trim() || null,
  };
  const others = days.filter((d) => d.date !== date);
  if (next.moodColorId === null && next.note === null) return others;
  return [...others, next].sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Set a day's mood and/or note. Optimistic, so the day fills in at once. */
export function useSetMoodDay() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ date, ...changes }: SetMoodDayInput & { date: LocalDate }) =>
      api.put<MoodDay>(`/api/moods/${date}`, changes),
    onMutate: async ({ date, ...changes }) => {
      const key = moodKeys.month(monthOf(date));
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<MoodMonth>(key);
      queryClient.setQueryData<MoodMonth>(key, (m) =>
        m ? { ...m, days: withMoodDay(m.days, date, changes) } : m,
      );
      return { key, before };
    },
    onError: (_err, _vars, context) => {
      if (context) queryClient.setQueryData(context.key, context.before);
    },
    onSettled: (_data, _err, { date }) => queryClient.invalidateQueries({ queryKey: moodKeys.month(monthOf(date)) }),
  });
}
