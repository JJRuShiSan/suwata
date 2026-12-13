"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon } from "@/components/icons";
import { useSetMoodDay } from "@/hooks/use-moods";
import { formatLocalDate, type LocalDate } from "@/lib/calendar";
import { MOOD_LIMITS, moodColorCss, textOnMoodColor } from "@/lib/mood";
import type { MoodColor, MoodDay } from "@/types/moods";

const NOTE_SAVE_DELAY_MS = 800;

/**
 * The picked day: choose its mood (the day fills with that colour) and keep a short
 * note, separate from journal entries. Shown only once a day is picked.
 */
export function MoodDayPanel({
  date,
  today,
  day,
  colors,
}: {
  date: LocalDate;
  today: LocalDate;
  day: MoodDay | undefined;
  colors: readonly MoodColor[];
}) {
  const headingId = useId();
  const { mutate: setDay } = useSetMoodDay();
  const [moodError, setMoodError] = useState(false);
  const current = day?.moodColorId ?? null;
  const currentLabel = colors.find((c) => c.id === current)?.label;

  function pick(id: string | null) {
    setMoodError(false);
    setDay({ date, moodColorId: id }, { onError: () => setMoodError(true) });
  }

  return (
    <section aria-labelledby={headingId} className="rounded-card border border-border bg-surface p-5 md:p-6">
      <h2 id={headingId} className="font-display text-2xl font-semibold text-ink">
        {date === today ? "Today" : formatLocalDate(date, "weekday")}
        <span className="block text-base font-normal text-ink-muted">
          {formatLocalDate(date, "date")}
          {currentLabel && ` · ${currentLabel}`}
        </span>
      </h2>

      <fieldset className="mt-4">
        <legend className="text-base font-semibold text-ink">How did you feel?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {colors.map((c) => {
            const on = c.id === current;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => pick(on ? null : c.id)}
                className={
                  "inline-flex min-h-11 items-center gap-2 rounded-full border bg-surface py-1.5 pr-3.5 pl-2 text-base text-ink transition-colors duration-150 hover:bg-canvas " +
                  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus " +
                  (on ? "border-transparent font-semibold outline-2 outline-focus" : "border-border")
                }
              >
                <span
                  aria-hidden="true"
                  className="grid size-6 place-items-center rounded-full border border-border-strong"
                  style={{ backgroundColor: moodColorCss(c.color) }}
                >
                  {on && <CheckIcon className="size-4" style={{ color: textOnMoodColor(c.color) }} />}
                </span>
                {c.label}
              </button>
            );
          })}
        </div>
        {colors.length === 0 && <p className="mt-2 text-base text-ink-muted">Add a mood on the right to start.</p>}
        <div role="alert" aria-atomic="true">
          {moodError && <p className="mt-2 text-sm font-semibold text-danger">We couldn&rsquo;t save that. Try again.</p>}
        </div>
      </fieldset>

      <NoteField key={date} date={date} saved={day?.note ?? ""} />
    </section>
  );
}

/** The day's note: saved a moment after typing stops, and when leaving the field. */
function NoteField({ date, saved }: { date: LocalDate; saved: string }) {
  const id = useId();
  const hintId = useId();
  const { mutate: setDay } = useSetMoodDay();
  const [text, setText] = useState(saved);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const lastSaved = useRef(saved);
  const left = MOOD_LIMITS.noteMax - text.length;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function save(value: string) {
    clearTimeout(timer.current);
    const next = value.trim();
    if (next === lastSaved.current.trim()) return;
    setStatus("saving");
    setDay(
      { date, note: next === "" ? null : next },
      {
        onSuccess: () => {
          lastSaved.current = next;
          setStatus("saved");
        },
        onError: () => setStatus("error"),
      },
    );
  }

  // Leaving the day (or the page) saves what was typed.
  const latest = useRef({ save, text });
  useEffect(() => {
    latest.current = { save, text };
  });
  useEffect(() => () => latest.current.save(latest.current.text), []);

  return (
    <div className="mt-5">
      <label htmlFor={id} className="text-base font-semibold text-ink">
        A short note <span className="font-normal text-ink-muted">(optional)</span>
      </label>
      <textarea
        id={id}
        rows={2}
        value={text}
        maxLength={MOOD_LIMITS.noteMax}
        aria-describedby={hintId}
        placeholder="What made today feel this way?"
        onChange={(e) => {
          const value = e.target.value;
          setText(value);
          setStatus("idle");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => save(value), NOTE_SAVE_DELAY_MS);
        }}
        onBlur={() => save(text)}
        className="mt-2 block w-full resize-y rounded-control border border-border-strong bg-surface px-3 py-2 text-base text-ink placeholder:text-ink-subtle focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
      />
      <p id={hintId} className="mt-1 text-sm text-ink-muted">
        Only you can see this. It&rsquo;s separate from your journal.
      </p>
      <div className="mt-0.5 flex justify-between gap-3 text-sm">
        <span role="status" aria-live="polite" className={status === "error" ? "font-semibold text-danger" : "text-ink-muted"}>
          {status === "saving"
            ? "Saving…"
            : status === "saved"
              ? "Note saved"
              : status === "error"
                ? "Couldn't save the note. Check your connection."
                : left <= 20
                  ? `${left} characters left`
                  : ""}
        </span>
        <span className="shrink-0 text-ink-muted" aria-hidden="true">
          {text.length}/{MOOD_LIMITS.noteMax}
        </span>
      </div>
    </div>
  );
}
