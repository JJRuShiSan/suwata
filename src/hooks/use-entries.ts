"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { EntrySummary, Streak } from "@/types/entries";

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
