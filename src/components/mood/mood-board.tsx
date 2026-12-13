"use client";

import { useEffect } from "react";
import { useMoodColors, useMoodMonth } from "@/hooks/use-moods";
import { useSessionUser } from "@/hooks/use-session-user";
import { monthOf, todayIn } from "@/lib/calendar";
import { useMoodStore } from "@/stores/mood.store";
import { MoodCalendar } from "./mood-calendar";
import { MoodDayPanel } from "./mood-day-panel";
import { MoodPalette } from "./mood-palette";

const mutedClass = "text-base text-ink-muted";
const retryClass = "py-2 font-semibold text-accent-strong underline decoration-1 underline-offset-4 hover:decoration-2";

/**
 * Mood (the owner's design): the month on the left, where a picked day gets a colour
 * and a note; "How are we feeling today?" and the member's own mood colours on the right.
 */
export function MoodBoard() {
  const { data: me } = useSessionUser();
  const today = me ? todayIn(me.timezone) : null;
  const { month, selected, open, select, showMonth } = useMoodStore();
  const colors = useMoodColors();
  const monthDays = useMoodMonth(month);
  // The picked day can be in another month than the one on screen. Its panel waits for
  // that month, so the note box never starts empty over a saved note.
  const pickedMonth = useMoodMonth(selected ? monthOf(selected) : null);

  useEffect(() => {
    if (today) open(today);
  }, [today, open]);

  const days = monthDays.data?.days ?? [];

  return (
    <div className="mx-auto max-w-[90rem] px-4 py-6 md:px-6 md:py-8 lg:px-10">
      <h1 className="font-display text-3xl font-semibold text-ink md:text-4xl">Mood</h1>
      <div aria-hidden="true" className="mt-3 mb-8 h-[3px] w-full rounded-full bg-accent-line" />

      {/* Phones: the question, then the month, then the moods. Wide: month left, the rest right. */}
      <div className="grid grid-cols-1 items-start gap-x-16 gap-y-8 lg:grid-cols-[minmax(18rem,26rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-2 lg:row-start-1">
          <h2 className="max-w-[12ch] font-display text-4xl leading-tight font-semibold text-ink md:text-5xl">
            How are we feeling today?
          </h2>
          <div aria-hidden="true" className="mt-4 h-[3px] w-full rounded-full bg-accent-line" />
        </div>

        <div className="flex flex-col gap-4 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:pl-8">
          {today && month && colors.data ? (
            <MoodCalendar
              month={month}
              today={today}
              selected={selected}
              days={days}
              colors={colors.data}
              onSelect={select}
              onShowMonth={showMonth}
            />
          ) : (
            <div className="rounded-card border border-border bg-surface p-6" aria-busy="true">
              <p className={mutedClass}>Loading your month…</p>
            </div>
          )}

          {monthDays.isError && (
            <p className="text-sm text-danger">
              We couldn&rsquo;t load this month&rsquo;s moods.{" "}
              <button type="button" onClick={() => monthDays.refetch()} className={retryClass}>
                Try again
              </button>
            </p>
          )}

          {today && selected && colors.data && pickedMonth.data ? (
            <MoodDayPanel
              date={selected}
              today={today}
              day={pickedMonth.data.days.find((d) => d.date === selected)}
              colors={colors.data}
            />
          ) : today && selected && pickedMonth.isError ? (
            <p className="text-sm text-danger">
              We couldn&rsquo;t open this day.{" "}
              <button type="button" onClick={() => pickedMonth.refetch()} className={retryClass}>
                Try again
              </button>
            </p>
          ) : today && selected ? (
            <p className={mutedClass} aria-busy="true">
              Opening this day…
            </p>
          ) : (
            today && <p className={mutedClass}>Pick a day to colour it and add a note.</p>
          )}
        </div>

        <section aria-labelledby="mood-customize" className="lg:col-start-2 lg:row-start-2">
          <h2 id="mood-customize" className="mb-3 font-display text-2xl font-semibold text-ink">
            Customize your mood color
          </h2>

          {colors.isPending ? (
            <p className={mutedClass}>Loading your moods…</p>
          ) : colors.isError ? (
            <div>
              <p className={mutedClass}>We couldn&rsquo;t load your moods.</p>
              <button type="button" onClick={() => colors.refetch()} className={retryClass}>
                Try again
              </button>
            </div>
          ) : (
            <MoodPalette colors={colors.data} days={days} />
          )}
        </section>
      </div>
    </div>
  );
}
