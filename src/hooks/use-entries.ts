"use client";

import {
  type QueryClient,
  useInfiniteQuery,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { LocalDate } from "@/lib/calendar";
import { calendarKeys } from "./use-calendar";
import type { EntryDetail, EntrySummary, Streak } from "@/types/entries";
import type { CreateEntryInput, UpdateEntryInput } from "@/validators/entries.validator";

/** Query keys for entries. Never put entry text in a key. */
export const entryKeys = {
  all: ["entries"] as const,
  mine: (limit: number) => ["entries", "mine", { limit }] as const,
  pages: (pageSize: number) => ["entries", "pages", { pageSize }] as const,
  detail: (id: string) => ["entries", "detail", id] as const,
  day: (date: LocalDate) => ["entries", "day", date] as const,
  streak: ["entries", "streak"] as const,
};

/** Every entry save (create, autosave, publish) runs under this key. */
const SAVE_KEY = ["entries", "save"] as const;

/**
 * After a save: the cached copy of that entry becomes exactly what the server stored,
 * so reopening it never shows older text. Lists and the streak are refetched; the
 * entry itself isn't (the save already returned it).
 */
export function rememberSavedEntry(queryClient: QueryClient, entry: EntryDetail) {
  queryClient.setQueryData(entryKeys.detail(entry.id), entry);
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: entryKeys.all, predicate: (q) => q.queryKey[1] !== "detail" }),
    queryClient.invalidateQueries({ queryKey: calendarKeys.all }),
  ]);
}

/** The signed-in member's newest entries (drafts included). */
export function useMyEntries(limit = 20) {
  return useQuery({
    queryKey: entryKeys.mine(limit),
    queryFn: ({ signal }) => api.get<EntrySummary[]>("/api/entries", { signal, query: { limit } }),
  });
}

/** One day's entries (Calendar), up to 50; the page says so if a day has more. */
export function useEntriesOn(date: LocalDate | null) {
  return useQuery({
    queryKey: entryKeys.day(date ?? ""),
    queryFn: ({ signal }) => api.get<EntrySummary[]>("/api/entries", { signal, query: { date: date!, limit: 50 } }),
    enabled: date !== null,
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
    mutationKey: SAVE_KEY,
    mutationFn: (input: CreateEntryInput) => api.post<EntryDetail>("/api/entries", input),
    // Hook-level, so it still runs for the save made while leaving the page.
    onSuccess: (entry) => rememberSavedEntry(queryClient, entry),
  });
}

/** Autosave (title/body) or publish ({ status: "published" }). */
export function useUpdateEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SAVE_KEY,
    mutationFn: ({ id, ...changes }: UpdateEntryInput & { id: string }) =>
      api.patch<EntryDetail>(`/api/entries/${id}`, changes),
    onSuccess: (entry) => rememberSavedEntry(queryClient, entry),
  });
}

/** True while any entry save is still on its way to the server. */
export function useEntrySaving() {
  return useIsMutating({ mutationKey: SAVE_KEY }) > 0;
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

/**
 * One of the member's own entries, in full (the edit page). Always read fresh from the
 * server when the page opens, and only once no save is still in flight (`enabled`), so
 * the editor never starts from older text. After that the editor owns the text, so
 * focusing the window doesn't refetch it.
 */
export function useEntry(id: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery(entryQueryOptions(id, enabled));
}

/**
 * `staleTime: 0` matters: when a save finishes and the query is turned back on, it
 * must fetch even if the cached copy is seconds old, or the page would wait forever.
 */
export function entryQueryOptions(id: string, enabled: boolean) {
  return {
    queryKey: entryKeys.detail(id),
    queryFn: ({ signal }: { signal: AbortSignal }) => api.get<EntryDetail>(`/api/entries/${id}`, { signal }),
    enabled,
    staleTime: 0,
    refetchOnMount: "always" as const,
    refetchOnWindowFocus: false,
  };
}

/** The edit page may open the editor only with data fetched after it mounted, and nothing saving. */
export function canOpenEntry(q: { isFetchedAfterMount: boolean; isFetching: boolean; saving: boolean }) {
  return q.isFetchedAfterMount && !q.isFetching && !q.saving;
}

/** Soft-delete an entry. */
export function useDeleteEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/entries/${id}`),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: entryKeys.detail(id) });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: entryKeys.all }),
        queryClient.invalidateQueries({ queryKey: calendarKeys.all }),
      ]);
    },
  });
}
