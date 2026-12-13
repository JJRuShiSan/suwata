import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import type { EntryDetail } from "@/types/entries";
import { calendarKeys } from "./use-calendar";
import { canOpenEntry, entryKeys, entryQueryOptions, rememberSavedEntry } from "./use-entries";

const entry = (body: string): EntryDetail => ({
  id: "e1",
  clientId: "c1",
  title: "A softer morning",
  body,
  status: "published",
  visibility: "private",
  localDate: "2026-12-13",
  createdAt: "2026-12-13T00:00:00Z",
  updatedAt: "2026-12-13T00:00:00Z",
});

describe("rememberSavedEntry", () => {
  it("puts the saved text in the entry's cache, so reopening shows it", async () => {
    const qc = new QueryClient();
    qc.setQueryData(entryKeys.detail("e1"), entry("before"));
    await rememberSavedEntry(qc, entry("after the last edit"));
    expect(qc.getQueryData<EntryDetail>(entryKeys.detail("e1"))?.body).toBe("after the last edit");
  });

  it("refreshes lists, the streak and the calendar, but not the entry it just stored", async () => {
    const qc = new QueryClient();
    qc.setQueryData(entryKeys.mine(20), []);
    qc.setQueryData(entryKeys.streak, { days: 0, wroteToday: false });
    qc.setQueryData(calendarKeys.month("2026-12"), { month: "2026-12", days: [] });
    await rememberSavedEntry(qc, entry("text"));
    const state = (key: readonly unknown[]) => qc.getQueryState(key)?.isInvalidated;
    expect(state(entryKeys.mine(20))).toBe(true);
    expect(state(entryKeys.streak)).toBe(true);
    expect(state(calendarKeys.month("2026-12"))).toBe(true);
    expect(state(entryKeys.detail("e1"))).toBe(false);
  });
});

describe("canOpenEntry", () => {
  it("opens only with data fetched on this visit and no save in flight", () => {
    expect(canOpenEntry({ isFetchedAfterMount: true, isFetching: false, saving: false })).toBe(true);
    // Cached from an earlier visit: wait for the fresh copy.
    expect(canOpenEntry({ isFetchedAfterMount: false, isFetching: true, saving: false })).toBe(false);
    // The save from closing it a moment ago hasn't landed yet.
    expect(canOpenEntry({ isFetchedAfterMount: true, isFetching: false, saving: true })).toBe(false);
    expect(canOpenEntry({ isFetchedAfterMount: true, isFetching: true, saving: false })).toBe(false);
  });
});

describe("entryQueryOptions", () => {
  it("fetches when turned back on after a save, even if the cached copy is seconds old", async () => {
    // The app's default staleTime is 30s; a fresh cache must not stop the fetch.
    const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } });
    qc.setQueryData(entryKeys.detail("e1"), entry("cached a moment ago"));
    const queryFn = vi.fn(async () => entry("fresh from the server"));
    const options = (enabled: boolean) => ({ ...entryQueryOptions("e1", enabled), queryFn });

    // Mounted while a save is still in flight: the query is off.
    const observer = new QueryObserver(qc, options(false));
    const unsubscribe = observer.subscribe(() => {});
    expect(queryFn).not.toHaveBeenCalled();

    // The save lands: the query turns on and must fetch.
    observer.setOptions(options(true));
    await vi.waitFor(() => expect(observer.getCurrentResult().isFetchedAfterMount).toBe(true));
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(observer.getCurrentResult().data?.body).toBe("fresh from the server");
    unsubscribe();
  });
});
