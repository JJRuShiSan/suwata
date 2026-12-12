"use client";

import Link from "next/link";
import { useId, useRef, type KeyboardEvent } from "react";
import { LandscapeMark } from "@/components/brand/landscape-mark";
import { LockIcon, PlusIcon, UsersIcon } from "@/components/icons";
import { useMyEntryPages } from "@/hooks/use-entries";
import { formatLocalDate } from "@/lib/calendar";
import { useJournalsStore, type JournalsTab } from "@/stores/journals.store";
import type { EntrySummary } from "@/types/entries";

const cardFrame = "rounded-card border border-border bg-surface";
const mutedClass = "text-base text-ink-muted";
const secondaryButton =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control bg-accent px-4 text-base font-semibold text-on-accent " +
  "transition-colors duration-150 hover:bg-accent-hover active:translate-y-px";

const TABS: { id: JournalsTab; label: string }[] = [
  { id: "mine", label: "My Entries" },
  { id: "community", label: "Community" },
];

/** Journals (README → Journals): My Entries | Community, New entry, a list of cards. */
export function JournalsBoard() {
  const tab = useJournalsStore((s) => s.tab);
  const setTab = useJournalsStore((s) => s.setTab);
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Tabs pattern: Left/Right (and Home/End) move between tabs and select them.
  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = TABS.length - 1;
    const next =
      e.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : e.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="mx-auto max-w-[90rem] px-4 py-6 md:px-6 md:py-8 lg:px-10">
      <h1 className="sr-only">Journals</h1>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Journal view" className="inline-flex rounded-full border border-border bg-surface p-1">
          {TABS.map(({ id, label }, index) => (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`${baseId}-panel`}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={(e) => onTabKey(e, index)}
              className={
                "rounded-full px-4 py-2 text-base font-semibold transition-colors duration-150 " +
                (tab === id ? "bg-accent text-on-accent" : "text-ink-muted hover:text-ink")
              }
            >
              {label}
            </button>
          ))}
        </div>

        <Link
          href="/journals/new"
          className="group inline-flex items-center rounded-full bg-accent font-semibold text-on-accent transition-colors duration-150 hover:bg-accent-hover"
        >
          <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-nav text-nav-ink">
            <PlusIcon className="size-5" />
          </span>
          <span className="py-2 pr-5 pl-3 text-base">New Entry</span>
        </Link>
      </div>
      <div aria-hidden="true" className="mt-4 mb-6 h-[3px] w-full rounded-full bg-accent-line" />

      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${tab}`}>
        {tab === "mine" ? <MyEntries /> : <CommunityLater />}
      </div>
    </div>
  );
}

function MyEntries() {
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } =
    useMyEntryPages(20);

  if (isPending) return <p className={mutedClass}>Loading your entries…</p>;

  if (isError) {
    return (
      <div className={`${cardFrame} p-6`}>
        <p className={mutedClass}>We couldn&rsquo;t load your entries.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-2 py-2 font-semibold text-accent-strong underline underline-offset-4"
        >
          Try again
        </button>
      </div>
    );
  }

  const entries = data.pages.flat();

  if (entries.length === 0) {
    return (
      <div className={`${cardFrame} flex flex-col items-start gap-3 p-6`}>
        <p className="font-display text-xl text-ink">No entries yet.</p>
        <p className={mutedClass}>Your first one can be a single line about today.</p>
        <Link href="/journals/new" className={secondaryButton}>
          <PlusIcon className="size-4" />
          Write your first entry
        </Link>
      </div>
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-4" aria-label="My entries">
        {entries.map((entry) => (
          <EntryCard key={entry.id} entry={entry} />
        ))}
      </ul>

      <div className="mt-6 flex flex-col items-center gap-2" aria-live="polite">
        {hasNextPage ? (
          <button
            type="button"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            aria-busy={isFetchingNextPage || undefined}
            className={secondaryButton + " disabled:cursor-wait"}
          >
            {isFetchingNextPage ? "Loading…" : "Show more"}
          </button>
        ) : (
          <p className="text-sm text-ink-subtle">That&rsquo;s every entry.</p>
        )}
        {isFetchNextPageError && (
          <p className="text-sm text-danger">We couldn&rsquo;t load more entries. Try Show more again.</p>
        )}
      </div>
    </>
  );
}

function EntryCard({ entry }: { entry: EntrySummary }) {
  const shared = entry.visibility === "community";
  return (
    <li
      className={`${cardFrame} relative px-5 py-5 transition-colors duration-150 hover:border-border-strong md:px-7 md:py-6 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus`}
    >
      <div className="flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-x-4">
        <h2 className="font-display text-2xl font-semibold">
          {/* The whole card is the link's hit area; the title is its accessible name. */}
          <Link
            href={`/journals/${entry.id}/edit`}
            className={`after:absolute after:inset-0 after:rounded-card focus-visible:outline-none ${entry.title ? "text-ink" : "text-ink-muted italic"}`}
          >
            {entry.title ?? "Untitled"}
          </Link>
        </h2>
        <time dateTime={entry.localDate} className="shrink-0 text-sm text-ink-muted">
          {formatLocalDate(entry.localDate)}
        </time>
      </div>
      {entry.excerpt && <p className="mt-2 line-clamp-3 text-base text-ink-muted">{entry.excerpt}</p>}
      <p className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <span className={`inline-flex items-center gap-1.5 ${shared ? "text-accent-strong" : "text-ink-muted"}`}>
          {shared ? <UsersIcon className="size-4" /> : <LockIcon className="size-4" />}
          {shared ? "Community" : "Only you"}
        </span>
        {entry.status === "draft" && <span className="text-ink-subtle">Draft</span>}
      </p>
    </li>
  );
}

/** The Community tab is built last, with its safeguards (crisis help, reports, guidelines). */
function CommunityLater() {
  return (
    <div className={`${cardFrame} flex flex-col items-start gap-4 p-6 md:flex-row md:items-center md:gap-6`}>
      <LandscapeMark className="size-20" />
      <div>
        <p className="font-display text-xl text-ink">The Community isn&rsquo;t open yet.</p>
        <p className={`mt-1 ${mutedClass}`}>
          When it opens, entries people choose to share will appear here. Until then, everything you write stays with
          you.
        </p>
      </div>
    </div>
  );
}
