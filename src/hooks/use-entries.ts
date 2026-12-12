"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { EntryDetail, EntrySummary, Streak } from "@/types/entries";
import type { CreateEntryInput, UpdateEntryInput } from "@/validators/entries.validator";

/** Query keys for entries. Never put entry text in a key. */
export const entryKeys = {
  all: ["entries"] as const,
  mine: (limit: number) => ["entries", "mine", { limit }] as const,
  pages: (pageSize: number) => ["entries", "pages", { pageSize }] as const,
  detail: (id: string) => ["entries", "detail", id] as const,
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

/** All of the member's entries, a page at a time (Journals → My Entries). */
export function useMyEntryPages(pageSize = 20) {
  return useInfiniteQuery({
    queryKey: entryKeys.pages(pageSize),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      api.get<EntrySummary[]>("/api/entries", { signal, query: { limit: pageSize, offset: pageParam } }),
    getNextPageParam: (last, all) => (last.length < pageSize ? undefined : all.length * pageSize),
  });
}

/** One of the member's own entries, in full (the edit page). */
export function useEntry(id: string) {
  return useQuery({
    queryKey: entryKeys.detail(id),
    queryFn: ({ signal }) => api.get<EntryDetail>(`/api/entries/${id}`, { signal }),
    // The editor owns the text once it's open; don't refetch underneath it.
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}

/** Soft-delete an entry. */
export function useDeleteEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/entries/${id}`),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: entryKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: entryKeys.all });
    },
  });
}
