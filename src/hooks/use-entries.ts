"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { EntryDetail, EntrySummary, Streak } from "@/types/entries";
import type { CreateEntryInput, UpdateEntryInput } from "@/validators/entries.validator";

/** Query keys for entries. Never put entry text in a key. */
export const entryKeys = {
  all: ["entries"] as const,
  mine: (limit: number) => ["entries", "mine", { limit }] as const,
  streak: ["entries", "streak"] as const,
};

/** The signed-in member's newest entries (drafts included). */
export function useMyEntries(limit = 20) {
  return useQuery({
    queryKey: entryKeys.mine(limit),
    queryFn: ({ signal }) => api.get<EntrySummary[]>("/api/entries", { signal, query: { limit } }),
  });
}

/** Writing streak, in the member's own timezone. */
export function useStreak() {
  return useQuery({
    queryKey: entryKeys.streak,
    queryFn: ({ signal }) => api.get<Streak>("/api/entries/streak", { signal }),
  });
}

/** Start a private draft. The caller supplies a clientId generated once per new entry. */
export function useCreateEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEntryInput) => api.post<EntryDetail>("/api/entries", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: entryKeys.all }),
  });
}

/** Autosave (title/body) or publish ({ status: "published" }). */
export function useUpdateEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...changes }: UpdateEntryInput & { id: string }) =>
      api.patch<EntryDetail>(`/api/entries/${id}`, changes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: entryKeys.all }),
  });
}
