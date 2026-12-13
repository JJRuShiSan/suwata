"use client";

import { useEffect, useId, useMemo, useRef, type KeyboardEvent } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";
import {
  addMonths,
  compareLocalDates,
  formatLocalDate,
  formatMonth,
  monthGrid,
  monthOf,
  moveInCalendar,
  type LocalDate,
  type Month,
} from "@/lib/calendar";
import { moodColorCss, needsLargeText, textOnMoodColor } from "@/lib/mood";
import type { MoodColor, MoodDay } from "@/types/moods";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => formatMonth(`2026-${String(i + 1).padStart(2, "0")}`).split(" ")[0]);

const iconButton =
  "grid size-10 place-items-center rounded-control text-ink transition-colors duration-150 hover:bg-canvas disabled:text-ink-subtle disabled:hover:bg-transparent";
const selectClass =
  "h-10 rounded-control border border-border-strong bg-surface px-2 text-base text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * The mood board's month (wireframe: a small calendar with month and year pickers).
 * A day with a mood is filled with that mood's colour; days still ahead can't be picked.
 */
export function MoodCalendar({
  month,
  today,
  selected,
  days,
  colors,
  onSelect,
  onShowMonth,
}: {
  month: Month;
  today: LocalDate;
  selected: LocalDate | null;
  days: readonly MoodDay[];
  colors: readonly MoodColor[];
  onSelect: (date: LocalDate) => void;
  onShowMonth: (month: Month) => void;
}) {
  const titleId = useId();
  const grid = useRef<HTMLTableElement>(null);
  const movedByKey = useRef(false);

  const weeks = useMemo(() => monthGrid(month), [month]);
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const colorById = useMemo(() => new Map(colors.map((c) => [c.id, c])), [colors]);

  const thisMonth = monthOf(today);
  const atLatest = month >= thisMonth;
  const year = Number(month.slice(0, 4));
  const years = Array.from({ length: 7 }, (_, i) => Number(thisMonth.slice(0, 4)) - 5 + i).filter(
    (y) => y <= Number(thisMonth.slice(0, 4)),
  );

  // One day is reachable with Tab: the picked one, else today, else the 1st.
  const focusDate =
    selected && monthOf(selected) === month ? selected : monthOf(today) === month ? today : `${month}-01`;

  useEffect(() => {
    if (!movedByKey.current || !selected) return;
    movedByKey.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-date="${selected}"]`)?.focus();
  }, [selected, month]);

  function onKey(e: KeyboardEvent<HTMLButtonElement>, date: LocalDate) {
    const next = moveInCalendar(e.key, date);
    if (!next) return;
    e.preventDefault();
    if (compareLocalDates(next, today) > 0) return; // days ahead can't be picked
    movedByKey.current = true;
    onSelect(next);
  }

  function pickMonth(nextMonth: Month) {
    onShowMonth(nextMonth > thisMonth ? thisMonth : nextMonth);
  }

  return (
    <div className="rounded-card border border-border bg-surface p-3 md:p-4">
      <h2 id={titleId} className="sr-only" aria-live="polite">
        {formatMonth(month)}
      </h2>
      <div className="flex items-center justify-between gap-1">
        <button type="button" onClick={() => pickMonth(addMonths(month, -1))} className={iconButton} aria-label="Previous month">
          <ChevronLeftIcon className="size-5" />
        </button>
        <div className="flex gap-1.5">
          <select
            aria-label="Month"
            value={Number(month.slice(5)) - 1}
            onChange={(e) => pickMonth(`${year}-${String(Number(e.target.value) + 1).padStart(2, "0")}`)}
            className={selectClass}
          >
            {MONTH_NAMES.map((name, i) => (
              <option key={name} value={i}>
                {name.slice(0, 3)}
              </option>
            ))}
          </select>
          <select
            aria-label="Year"
            value={year}
            onChange={(e) => pickMonth(`${e.target.value}${month.slice(4)}`)}
            className={selectClass}
          >
            {(years.includes(year) ? years : [year, ...years]).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => pickMonth(addMonths(month, 1))}
          disabled={atLatest}
          className={iconButton}
          aria-label="Next month"
        >
          <ChevronRightIcon className="size-5" />
        </button>
      </div>

      <table ref={grid} role="grid" aria-labelledby={titleId} className="mt-2 w-full table-fixed border-separate border-spacing-1">
        <thead>
          <tr>
            {WEEKDAYS.map((day) => (
              <th key={day} scope="col" className="pb-1 text-center text-xs font-semibold text-ink-muted">
                <span aria-hidden="true">{day.slice(0, 2)}</span>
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
                const ahead = compareLocalDates(date, today) > 0;
                const day = byDate.get(date);
                const mood = day?.moodColorId ? colorById.get(day.moodColorId) : undefined;
                const isToday = date === today;
                const isSelected = date === selected;
                const label =
                  formatLocalDate(date) +
                  (mood ? `, ${mood.label}` : "") +
                  (day?.note ? ", has a note" : "") +
                  (ahead ? ", still ahead" : "") +
                  (isSelected ? ", selected" : "");
                return (
                  <td key={date} aria-selected={isSelected} className="p-0 text-center">
                    <button
                      type="button"
                      data-date={date}
                      tabIndex={date === focusDate ? 0 : -1}
                      disabled={ahead}
                      aria-label={label}
                      aria-current={isToday ? "date" : undefined}
                      onClick={() => onSelect(date)}
                      onKeyDown={(e) => onKey(e, date)}
                      style={mood ? { backgroundColor: moodColorCss(mood.color), color: textOnMoodColor(mood.color) } : undefined}
                      className={
                        "relative mx-auto grid aspect-square w-full max-w-11 place-items-center rounded-control text-base " +
                        "transition-colors duration-150 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus " +
                        "disabled:cursor-not-allowed " +
                        (mood
                          ? `border border-border-strong ${needsLargeText(mood.color) ? "text-xl font-bold " : "font-semibold "}`
                          : ahead ? "text-ink-subtle " : inMonth ? "text-ink hover:bg-canvas " : "text-ink-subtle hover:bg-canvas ") +
                        (isSelected ? "outline-2 outline-offset-2 outline-accent-strong " : "") +
                        (isToday ? "underline decoration-2 underline-offset-4 " : "")
                      }
                    >
                      <span aria-hidden="true">{Number(date.slice(8))}</span>
                      {day?.note && (
                        <span
                          aria-hidden="true"
                          className={`absolute right-1 bottom-1 size-1.5 rounded-full ${mood ? "" : "bg-ink-muted"}`}
                          style={mood ? { backgroundColor: textOnMoodColor(mood.color) } : undefined}
                        />
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
