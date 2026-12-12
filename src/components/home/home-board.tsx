"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LandscapeMark } from "@/components/brand/landscape-mark";
import { LockIcon, PlusIcon, UsersIcon } from "@/components/icons";
import { useMyEntries, useStreak } from "@/hooks/use-entries";
import { useSessionUser } from "@/hooks/use-session-user";
import { formatLocalDate, todayIn } from "@/lib/calendar";
import { quoteFor } from "@/lib/quotes";
import type { EntrySummary } from "@/types/entries";

const cardFrame = "rounded-card border border-border bg-surface";
const cardClass = `${cardFrame} p-5 md:p-6`;
const cardTitleClass = "font-display text-2xl font-semibold text-ink";
const mutedClass = "text-base text-ink-muted";
const secondaryLinkClass =
  "inline-flex h-11 shrink-0 items-center whitespace-nowrap justify-center gap-2 rounded-control bg-accent px-4 text-base font-semibold text-on-accent " +
  "transition-colors duration-150 hover:bg-accent-hover active:translate-y-px";
const textLinkClass =
  "font-semibold text-accent-strong underline decoration-1 underline-offset-4 hover:decoration-2";

/** Home: a board of cards (README → Home). Data comes only through the hooks. */
export function HomeBoard() {
  const { data: me } = useSessionUser();
  // "Today" is the member's own day (their profile timezone), so it waits for the profile.
  // The server and the browser could disagree on any other guess.
  const today = me ? todayIn(me.timezone) : undefined;

  return (
    <div className="mx-auto max-w-[90rem] px-4 py-6 md:px-6 md:py-8 lg:px-10">
      <h1 className="font-display text-3xl font-semibold text-ink md:text-4xl">Home</h1>
      <div aria-hidden="true" className="mt-3 mb-6 h-[3px] w-full rounded-full bg-accent-line" />

      <div className="grid gap-4 md:gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
        <div className="grid content-start gap-4 md:gap-5">
          <div className="grid gap-4 md:grid-cols-2 md:gap-5">
            <section aria-labelledby="today-title" className={cardClass}>
              <h2 id="today-title" className="text-sm font-semibold text-ink-muted">
                Today
              </h2>
              <p className="mt-1 font-display text-2xl font-semibold text-ink">
                {today ? formatLocalDate(today) : <span className="text-ink-subtle">…</span>}
              </p>
            </section>

            <section aria-labelledby="mood-title" className={`${cardClass} flex flex-col items-start gap-3`}>
              <h2 id="mood-title" className="font-display text-2xl font-semibold text-ink">
                How are you feeling today?
              </h2>
              <Link href="/mood" className={secondaryLinkClass}>
                Check in
              </Link>
            </section>
          </div>

          <figure className="rounded-card border-l-4 border-accent-strong bg-accent px-5 py-3 text-on-accent">
            <blockquote className="font-display text-xl italic">
              {today ? `“${quoteFor(today)}”` : <span className="text-ink-subtle">…</span>}
            </blockquote>
            <figcaption className="sr-only">Quote of the day</figcaption>
          </figure>

          <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-5">
            <section aria-labelledby="routine-title" className={cardClass}>
              <h2 id="routine-title" className={cardTitleClass}>
                Daily routine
              </h2>
              <p className={`mt-2 ${mutedClass}`}>
                The small things you do each day will show here, ready to tick off.
              </p>
              <Link href="/todo" className={`mt-4 ${secondaryLinkClass}`}>
                Set up your routine
              </Link>
            </section>

            <StreakCard />
          </div>
        </div>

        <MotivationCard />
      </div>

      <JournalEntries />
    </div>
  );
}

function StreakCard() {
  const { data: streak, isPending, isError } = useStreak();

  let body: ReactNode;
  if (isPending) body = <p className={mutedClass}>Counting…</p>;
  else if (isError) body = <p className={mutedClass}>We couldn&rsquo;t load your streak right now.</p>;
  else
    body = (
      <>
        <p className="font-display text-4xl font-semibold text-ink">
          {streak.days} {streak.days === 1 ? "day" : "days"}
        </p>
        <p className={`mt-2 ${mutedClass}`}>
          {streak.wroteToday
            ? "You've written today. See you tomorrow."
            : streak.days > 0
              ? "Write today to keep it going."
              : "Write an entry to start one."}
        </p>
      </>
    );

  return (
    <section aria-labelledby="streak-title" className={cardClass}>
      <h2 id="streak-title" className={cardTitleClass}>
        Streak
      </h2>
      <div className="mt-2">{body}</div>
    </section>
  );
}

/** The member's own picture later (Profile); the sky-and-hills illustration until then. */
function MotivationCard() {
  return (
    <section
      aria-label="Your motivational picture"
      className={`${cardClass} flex flex-col items-center justify-center gap-4 text-center lg:row-span-1`}
    >
      <LandscapeMark className="size-40 md:size-48" />
      <p className={mutedClass}>A picture that keeps you going. You&rsquo;ll be able to choose your own in Profile.</p>
    </section>
  );
}

function JournalEntries() {
  const { data: entries, isPending, isError, refetch } = useMyEntries(20);

  return (
    <section aria-labelledby="entries-title" className="mt-8">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 id="entries-title" className="font-display text-2xl font-semibold text-ink md:text-3xl">
          Journal entries
        </h2>
        {/* With no entries, the empty state below offers the same action. */}
        {entries && entries.length > 0 && (
          <Link href="/journals/new" className={secondaryLinkClass}>
            <PlusIcon className="size-4" />
            New Entry
          </Link>
        )}
      </div>
      <div aria-hidden="true" className="mb-4 h-[3px] w-full rounded-full bg-accent-line" />

      <div className={`${cardFrame} max-h-[32rem] overflow-y-auto`}>
        {isPending ? (
          <p className={`p-6 ${mutedClass}`}>Loading your entries…</p>
        ) : isError ? (
          <div className="p-6">
            <p className={mutedClass}>We couldn&rsquo;t load your entries.</p>
            <button type="button" onClick={() => refetch()} className={`mt-2 py-2 ${textLinkClass}`}>
              Try again
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-start gap-3 p-6">
            <p className="font-display text-xl text-ink">No entries yet.</p>
            <p className={mutedClass}>Your first one can be a single line about today.</p>
            <Link href="/journals/new" className={secondaryLinkClass}>
              <PlusIcon className="size-4" />
              Write your first entry
            </Link>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-border">
              {entries.map((entry) => (
                <EntryRow key={entry.id} entry={entry} />
              ))}
            </ul>
            <div className="border-t border-border px-5 py-3 md:px-6">
              <Link href="/journals" className={`inline-block py-2 ${textLinkClass}`}>
                See all entries
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function EntryRow({ entry }: { entry: EntrySummary }) {
  const shared = entry.visibility === "community";
  return (
    <li className="relative px-5 py-4 transition-colors duration-150 hover:bg-canvas md:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-display text-xl font-semibold">
          {/* The whole row is the link's hit area; the title is its accessible name. */}
          <Link
            href={`/journals/${entry.id}/edit`}
            className={`rounded-control after:absolute after:inset-0 ${entry.title ? "text-ink" : "text-ink-muted italic"}`}
          >
            {entry.title ?? "Untitled"}
          </Link>
        </h3>
        <p className="text-sm text-ink-muted">{formatLocalDate(entry.localDate, "short")}</p>
      </div>
      {entry.excerpt && <p className="mt-1 line-clamp-2 text-base text-ink-muted">{entry.excerpt}</p>}
      <p className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <span className={`inline-flex items-center gap-1.5 ${shared ? "text-accent-strong" : "text-ink-muted"}`}>
          {shared ? <UsersIcon className="size-4" /> : <LockIcon className="size-4" />}
          {shared ? "Community" : "Only you"}
        </span>
        {entry.status === "draft" && <span className="text-ink-subtle">Draft</span>}
      </p>
    </li>
  );
}
