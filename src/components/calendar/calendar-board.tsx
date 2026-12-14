"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, type KeyboardEvent } from "react";
import { ChevronLeftIcon, ChevronRightIcon, PenIcon, PlusIcon } from "@/components/icons";
import { EntryRow } from "@/components/journals/entry-row";
import { useCalendarMonth } from "@/hooks/use-calendar";
import { useEntriesOn } from "@/hooks/use-entries";
import { useMoodColors, useMoodMonth } from "@/hooks/use-moods";
import { useTasks, useUpdateTask } from "@/hooks/use-tasks";
import { Checkbox } from "@/components/ui/checkbox";
import { moodColorCss } from "@/lib/mood";
import { formatDue, isOverdue, reminders, upcoming, UPCOMING_DAYS } from "@/lib/tasks";
import type { Task } from "@/types/tasks";
import { useSessionUser } from "@/hooks/use-session-user";
import {
  addMonths,
  compareLocalDates,
  formatLocalDate,
  formatMonth,
  monthGrid,
  monthOf,
  moveInCalendar,
  todayIn,
  type LocalDate,
} from "@/lib/calendar";
import { useCalendarStore } from "@/stores/calendar.store";

const cardFrame = "rounded-card border border-border bg-surface";
const cardTitleClass = "font-display text-2xl font-semibold text-ink";
const mutedClass = "text-base text-ink-muted";
const textLinkClass =
  "font-semibold text-accent-strong underline decoration-1 underline-offset-4 hover:decoration-2";
const accentButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control bg-accent px-4 text-base font-semibold text-on-accent " +
  "transition-colors duration-150 hover:bg-accent-hover active:translate-y-px";
const iconButton =
  "grid size-11 place-items-center rounded-control text-ink transition-colors duration-150 hover:bg-canvas";

/** Most entries listed for one day (the API's page limit). */
const DAY_LIMIT = 50;

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Calendar (README → Calendar): today and tasks on the left, the month on the right. */
export function CalendarBoard() {
  const { data: me } = useSessionUser();
  // "Today" is the member's own day, so everything waits for their timezone.
  const today = me ? todayIn(me.timezone) : null;
  const open = useCalendarStore((s) => s.open);
  const todayId = useId();

  useEffect(() => {
    if (today) open(today);
  }, [today, open]);

  return (
    <div className="mx-auto max-w-[90rem] px-4 py-6 md:px-6 md:py-8 lg:px-10">
      <h1 className="sr-only">Calendar</h1>

      {/* Phones read top to bottom: today, the month, the chosen day, then tasks. */}
      <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-[minmax(15rem,19rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <section aria-labelledby={todayId} className={`${cardFrame} p-5 md:p-6 lg:col-start-1 lg:row-start-1`}>
          <h2 id={todayId} className="text-sm font-semibold text-ink-muted">
            Date today
          </h2>
          {today ? (
            <p className="mt-1">
              <span className="block text-base font-semibold text-ink-muted">
                {formatLocalDate(today, "weekday")}
              </span>
              <span className="block font-display text-2xl font-semibold text-ink">
                {formatLocalDate(today, "date")}
              </span>
            </p>
          ) : (
            <p className="mt-1 font-display text-2xl text-ink-subtle">…</p>
          )}
        </section>

        <div className="grid gap-4 md:gap-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <MonthCalendar today={today} />
          <DayEntries today={today} />
        </div>

        <div className="grid gap-4 md:gap-5 lg:col-start-1 lg:row-start-2">
          <TasksCard kind="reminders" today={today} />
          <TasksCard kind="upcoming" today={today} />
        </div>
      </div>
    </div>
  );
}

function MonthCalendar({ today }: { today: LocalDate | null }) {
  const month = useCalendarStore((s) => s.month);
  const selected = useCalendarStore((s) => s.selected);
  const select = useCalendarStore((s) => s.select);
  const showMonth = useCalendarStore((s) => s.showMonth);
  const { data, isError, refetch } = useCalendarMonth(month);
  const titleId = useId();
  const grid = useRef<HTMLTableElement>(null);
  const movedByKey = useRef(false);

  const weeks = useMemo(() => (month ? monthGrid(month) : []), [month]);
  const counts = useMemo(() => new Map(data?.days.map((d) => [d.date, d.entries])), [data]);
  const { data: moodMonth } = useMoodMonth(month);
  const { data: moodColors } = useMoodColors();
  // Each day's mood (colour and name), shown as a small box beside the day's number.
  const moods = useMemo(() => {
    const byId = new Map(moodColors?.map((c) => [c.id, c]));
    return new Map(
      (moodMonth?.days ?? []).flatMap((d) => {
        const c = d.moodColorId ? byId.get(d.moodColorId) : undefined;
        return c ? [[d.date, c] as const] : [];
      }),
    );
  }, [moodMonth, moodColors]);

  // One day in the grid is reachable with Tab: the selected one, or the 1st of the month.
  const focusDate = selected && month && monthOf(selected) === month ? selected : month ? `${month}-01` : null;

  // After an arrow key, move focus to the newly selected day (it may be in a new month).
  useEffect(() => {
    if (!movedByKey.current || !selected) return;
    movedByKey.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${selected}"]`)?.focus();
  }, [selected, month]);

  function onKey(e: KeyboardEvent<HTMLButtonElement>, date: LocalDate) {
    const next = moveInCalendar(e.key, date);
    if (!next) return;
    e.preventDefault();
    movedByKey.current = true;
    select(next);
  }

  if (!month) {
    return (
      <section className={`${cardFrame} p-6`} aria-busy="true">
        <p className={mutedClass}>Loading your calendar…</p>
      </section>
    );
  }

  return (
    <section aria-labelledby={titleId} className={`${cardFrame} overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-2 py-2 md:px-5 md:py-3">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => showMonth(addMonths(month, -1))} className={iconButton} aria-label="Previous month">
            <ChevronLeftIcon className="size-5" />
          </button>
          <h2 id={titleId} aria-live="polite" className="min-w-0 text-center font-display text-lg font-semibold whitespace-nowrap text-ink sm:text-2xl md:text-3xl">
            {formatMonth(month)}
          </h2>
          <button type="button" onClick={() => showMonth(addMonths(month, 1))} className={iconButton} aria-label="Next month">
            <ChevronRightIcon className="size-5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => today && select(today)}
          disabled={!today}
          className={accentButton + " shrink-0 px-3 disabled:cursor-wait md:px-4"}
        >
          Today
        </button>
      </div>

      <table
        ref={grid}
        role="grid"
        aria-labelledby={titleId}
        className="w-full table-fixed border-collapse [&_tbody_tr:last-child>td]:border-b-0 [&_tr>*:first-child]:border-l-0 [&_tr>*:last-child]:border-r-0"
      >
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th key={day} scope="col" className="py-2 text-center text-sm font-semibold text-ink-muted">
                <span aria-hidden="true" className="md:hidden">{day[0]}</span>
                <span aria-hidden="true" className="hidden md:inline">{day.slice(0, 3)}</span>
                <span className="sr-only">{day}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((date) => {
                const inMonth = monthOf(date) === month;
                const entries = inMonth ? (counts.get(date) ?? 0) : 0;
                const isToday = date === today;
                const isSelected = date === selected;
                const count = `${entries} ${entries === 1 ? "entry" : "entries"}`;
                const mood = inMonth ? moods.get(date) : undefined;
                // aria-current="date" already announces today.
                // Focus is on the button, so "selected" is said in its label, not just on the cell.
                const label =
                  formatLocalDate(date) +
                  (mood ? `, felt ${mood.label}` : "") +
                  (entries ? `, ${count}` : "") +
                  (isSelected ? ", selected" : "");
                return (
                  <td key={date} aria-selected={isSelected} className="h-16 border border-border p-0 align-top md:h-24">
                    <button
                      type="button"
                      data-date={date}
                      tabIndex={date === focusDate ? 0 : -1}
                      aria-label={label}
                      aria-current={isToday ? "date" : undefined}
                      onClick={() => select(date)}
                      onKeyDown={(e) => onKey(e, date)}
                      className={
                        "flex size-full flex-col items-start justify-between p-1.5 text-left transition-colors duration-150 hover:bg-canvas md:p-2 " +
                        "focus-visible:outline-[3px] focus-visible:-outline-offset-2 focus-visible:outline-focus " +
                        (isSelected ? "outline-2 -outline-offset-2 outline-accent-strong " : "") +
                        (inMonth ? "text-ink" : "text-ink-subtle")
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="flex flex-col items-start gap-0.5 md:flex-row md:items-center md:gap-1.5"
                      >
                        <span
                          className={
                            "grid size-7 place-items-center rounded-full text-base md:size-8 " +
                            (isToday ? "bg-accent font-semibold text-on-accent" : "")
                          }
                        >
                          {Number(date.slice(8))}
                        </span>
                        {mood && (
                          <span
                            title={mood.label}
                            className="ml-1 size-2.5 shrink-0 rounded-sm md:ml-0 border border-border-strong md:size-3"
                            style={{ backgroundColor: moodColorCss(mood.color) }}
                          />
                        )}
                      </span>
                      {entries > 0 && (
                        <span aria-hidden="true" title={count} className="inline-flex items-center gap-1 px-1 text-sm text-ink-muted">
                          <PenIcon className="size-3.5 shrink-0" />
                          {entries}
                        </span>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {isError && (
        <p className="flex flex-wrap items-center gap-x-3 border-t border-border px-5 py-3 text-sm text-danger">
          We couldn&rsquo;t load this month&rsquo;s entries.
          <button type="button" onClick={() => refetch()} className={`py-2 ${textLinkClass}`}>
            Try again
          </button>
        </p>
      )}
    </section>
  );
}

/** The entries written on the selected day. */
function DayEntries({ today }: { today: LocalDate | null }) {
  const selected = useCalendarStore((s) => s.selected);
  const dayId = useId();
  const { data: entries, isPending, isError, refetch } = useEntriesOn(selected);

  if (!selected) return null;

  const isToday = selected === today;
  const future = today !== null && compareLocalDates(selected, today) > 0;

  return (
    <section aria-labelledby={dayId} className={cardFrame}>
      <div className="flex flex-wrap items-baseline justify-start gap-x-3 gap-y-1 border-b border-border px-5 py-4 md:px-6">
        <h2 id={dayId} className={cardTitleClass}>
          {formatLocalDate(selected)}
        </h2>
        {isToday && <span className="text-sm font-semibold text-accent-strong">Today</span>}
      </div>

      {isPending ? (
        <p className={`p-5 md:p-6 ${mutedClass}`}>Loading this day&rsquo;s entries…</p>
      ) : isError ? (
        <div className="p-5 md:p-6">
          <p className={mutedClass}>We couldn&rsquo;t load this day&rsquo;s entries.</p>
          <button type="button" onClick={() => refetch()} className={`mt-2 py-2 ${textLinkClass}`}>
            Try again
          </button>
        </div>
      ) : entries.length > 0 ? (
        <>
          <ul className="divide-y divide-border" aria-label={`Entries on ${formatLocalDate(selected)}`}>
            {entries.map((entry) => (
              <EntryRow key={entry.id} entry={entry} showDate={false} />
            ))}
          </ul>
          {entries.length >= DAY_LIMIT && (
            <p className="border-t border-border px-5 py-3 text-sm text-ink-muted md:px-6">
              Showing the first {DAY_LIMIT} entries of this day.{" "}
              <Link href="/journals" className={textLinkClass}>
                See all in Journals
              </Link>
            </p>
          )}
        </>
      ) : isToday ? (
        <div className="flex flex-col items-start gap-3 p-5 md:p-6">
          <p className={mutedClass}>Nothing written today yet.</p>
          <Link href="/journals/new" className={accentButton}>
            <PlusIcon className="size-4" />
            Write today&rsquo;s entry
          </Link>
        </div>
      ) : (
        <p className={`p-5 md:p-6 ${mutedClass}`}>
          {future ? "Nothing here yet. This day is still ahead." : "Nothing was written on this day."}
        </p>
      )}
    </section>
  );
}

const TASK_CARDS = {
  reminders: { title: "Reminders", empty: "Nothing due today. Enjoy the space." },
  upcoming: { title: "Upcoming tasks", empty: `Nothing due in the next ${UPCOMING_DAYS} days.` },
};

/** Reminders (due today or earlier) or Upcoming tasks (the next few days), as checkboxes. */
function TasksCard({ kind, today }: { kind: keyof typeof TASK_CARDS; today: LocalDate | null }) {
  const { title, empty } = TASK_CARDS[kind];
  const titleId = useId();
  const { data, isPending, isError, refetch } = useTasks();
  const { mutate: update } = useUpdateTask();
  const list = today && data ? (kind === "reminders" ? reminders(data, today) : upcoming(data, today)) : [];

  return (
    <section aria-labelledby={titleId} className={`${cardFrame} p-5 md:p-6`}>
      <h2 id={titleId} className={cardTitleClass}>
        {title}
      </h2>
      {!today || isPending ? (
        <p className={`mt-2 ${mutedClass}`}>Loading your tasks…</p>
      ) : isError ? (
        <p className={`mt-2 ${mutedClass}`}>
          We couldn&rsquo;t load your tasks.{" "}
          <button type="button" onClick={() => refetch()} className={`py-2 ${textLinkClass}`}>
            Try again
          </button>
        </p>
      ) : list.length === 0 ? (
        <p className={`mt-2 ${mutedClass}`}>{empty}</p>
      ) : (
        <ul className="mt-2 flex flex-col" aria-labelledby={titleId}>
          {list.map((task) => (
            <li key={task.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
                <Checkbox checked={task.done} onChange={(e) => update({ id: task.id, done: e.target.checked })} />
                <span className="min-w-0">
                  <span className={"block text-base " + (task.done ? "text-ink-muted line-through" : "text-ink")}>
                    {task.title}
                  </span>
                  <DueNote task={task} today={today} />
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <Link href="/todo" className={`mt-3 inline-block py-2 text-sm ${textLinkClass}`}>
        Open To-Do
      </Link>
    </section>
  );
}

function DueNote({ task, today }: { task: Task; today: LocalDate }) {
  if (!task.dueDate || task.dueDate === today) return null;
  const when = formatDue(task.dueDate, today);
  return <span className="block text-sm text-ink-muted">{isOverdue(task, today) ? `Was due ${when}` : when}</span>;
}
