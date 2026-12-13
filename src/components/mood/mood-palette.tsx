"use client";

import { useEffect, useRef, useState } from "react";
import { PlusIcon, TrashIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useCreateMoodColor, useDeleteMoodColor, useUpdateMoodColor } from "@/hooks/use-moods";
import { isApiClientError } from "@/lib/api/client";
import { DEFAULT_MOOD_COLORS, MOOD_LIMITS, moodColorCss, normalizeHexColor, unusedDefaultColor } from "@/lib/mood";
import type { MoodColor, MoodDay } from "@/types/moods";

const COLOR_SAVE_DELAY_MS = 400;

/**
 * "Customize your mood color": each row is a colour square (opens the colour picker),
 * the mood's name (type to rename), and a remove button. "Add more" adds a row.
 */
export function MoodPalette({ colors, days }: { colors: readonly MoodColor[]; days: readonly MoodDay[] }) {
  const { mutate: create, isPending: adding } = useCreateMoodColor();
  const [addError, setAddError] = useState<string | null>(null);
  // A new mood opens ready to name, or ready to recolour when it had to reuse a colour.
  const [focus, setFocus] = useState<{ id: string; field: "label" | "color" } | null>(null);
  const used = new Map<string, number>();
  for (const d of days) if (d.moodColorId) used.set(d.moodColorId, (used.get(d.moodColorId) ?? 0) + 1);
  const full = colors.length >= MOOD_LIMITS.maxColors;

  function add() {
    setAddError(null);
    const unused = unusedDefaultColor(colors.map((c) => c.color));
    create(
      { label: "New mood", color: unused ?? DEFAULT_MOOD_COLORS[0].color },
      {
        onSuccess: (color) => setFocus({ id: color.id, field: unused ? "label" : "color" }),
        onError: (err) =>
          setAddError(isApiClientError(err) ? err.message : "We couldn't add a mood. Check your connection."),
      },
    );
  }

  return (
    <div>
      <ul className="flex max-w-lg flex-col gap-2" aria-label="Your moods">
        {colors.map((c) => (
          <PaletteRow
            key={c.id}
            color={c}
            daysThisMonth={used.get(c.id) ?? 0}
            focusField={focus?.id === c.id ? focus.field : null}
          />
        ))}
      </ul>

      <div className="mt-3">
        <button
          type="button"
          onClick={add}
          disabled={adding || full}
          aria-busy={adding || undefined}
          className="inline-flex min-h-11 items-center gap-2 rounded-control px-2 text-base font-semibold text-accent-strong underline decoration-1 underline-offset-4 hover:decoration-2 disabled:cursor-not-allowed disabled:text-ink-subtle disabled:no-underline"
        >
          <PlusIcon className="size-4" />
          Add more
        </button>
        {full && <p className="text-sm text-ink-muted">You can keep up to {MOOD_LIMITS.maxColors} moods.</p>}
        <div role="alert" aria-atomic="true">
          {addError && <p className="text-sm font-semibold text-danger">{addError}</p>}
        </div>
      </div>
    </div>
  );
}

function PaletteRow({
  color,
  daysThisMonth,
  focusField,
}: {
  color: MoodColor;
  daysThisMonth: number;
  focusField: "label" | "color" | null;
}) {
  const { mutate: update } = useUpdateMoodColor();
  const { mutate: remove, isPending: removing } = useDeleteMoodColor();
  const [label, setLabel] = useState(color.label);
  const [hex, setHex] = useState(color.color);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const labelInput = useRef<HTMLInputElement>(null);
  const colorInput = useRef<HTMLInputElement>(null);
  const colorTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // A newly added mood opens with its name selected, or its colour, ready to change.
  useEffect(() => {
    if (focusField === "label") {
      labelInput.current?.focus();
      labelInput.current?.select();
    } else if (focusField === "color") {
      colorInput.current?.focus();
    }
  }, [focusField]);

  // A colour picked just before leaving the page is still saved (not after a remove).
  const pendingColor = useRef<string | null>(null);
  const removed = useRef(false);
  useEffect(
    () => () => {
      clearTimeout(colorTimer.current);
      if (pendingColor.current && !removed.current) update({ id: color.id, color: pendingColor.current });
    },
    // Runs once on unmount; `update` and the id don't change for this row.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const failed = (fallback: string) => (err: unknown) =>
    setError(isApiClientError(err) && err.code === "VALIDATION_ERROR" ? err.message : fallback);

  function saveLabel() {
    const next = label.trim();
    if (next === color.label) return setLabel(color.label);
    if (next === "") {
      setLabel(color.label);
      return setError("A mood needs a name. We kept the old one.");
    }
    setError(null);
    update(
      { id: color.id, label: next },
      { onError: (err) => (setLabel(color.label), failed("We couldn't rename this mood.")(err)) },
    );
  }

  function changeColor(value: string) {
    setHex(value);
    setError(null);
    pendingColor.current = value;
    clearTimeout(colorTimer.current);
    // The picker reports every step while dragging; save once it settles.
    colorTimer.current = setTimeout(() => {
      pendingColor.current = null;
      update(
        { id: color.id, color: value },
        {
          onError: (err) => {
            setHex(color.color); // back to the colour the server kept
            failed("We couldn't save that colour.")(err);
          },
        },
      );
    }, COLOR_SAVE_DELAY_MS);
  }

  return (
    <li>
      <div className="flex items-center gap-3">
        <label
          className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-control has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
          title="Change colour"
        >
          <span
            aria-hidden="true"
            className="size-8 rounded-control border border-border-strong"
            style={{ backgroundColor: moodColorCss(normalizeHexColor(hex)) }}
          />
          <input
            ref={colorInput}
            type="color"
            value={hex.toLowerCase()}
            onChange={(e) => changeColor(e.target.value)}
            aria-label={`Colour for ${color.label}`}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
        <input
          ref={labelInput}
          type="text"
          value={label}
          maxLength={MOOD_LIMITS.labelMax}
          aria-label={`Name for the ${color.label} mood`}
          onChange={(e) => setLabel(e.target.value)}
          onBlur={saveLabel}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              setLabel(color.label);
              e.currentTarget.blur();
            }
          }}
          className="h-11 min-w-0 flex-1 rounded-control border border-border bg-surface px-2 text-lg text-ink hover:border-border-strong focus:border-border-strong focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
        <span className="hidden w-32 shrink-0 text-right text-sm whitespace-nowrap text-ink-muted sm:inline">
          {daysThisMonth === 0 ? "" : `${daysThisMonth} ${daysThisMonth === 1 ? "day" : "days"} this month`}
        </span>
        <button
          type="button"
          onClick={() => {
            setRemoveError(null);
            setConfirming(true);
          }}
          aria-label={`Remove ${color.label}`}
          title="Remove"
          className="grid size-11 shrink-0 place-items-center rounded-control text-ink-muted transition-colors duration-150 hover:bg-canvas hover:text-danger"
        >
          <TrashIcon className="size-5" />
        </button>
      </div>
      <div role="alert" aria-atomic="true">
        {error && <p className="mt-1 pl-14 text-sm font-semibold text-danger">{error}</p>}
      </div>

      <ConfirmDialog
        open={confirming}
        title={`Remove ${color.label}?`}
        confirmLabel={removing ? "Removing…" : "Remove"}
        danger
        pending={removing}
        error={removeError}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          // Set before the request: the list can refresh (and this row unmount) before
          // the success callback runs, and a removed mood must not be saved again.
          removed.current = true;
          remove(color.id, {
            onSuccess: () => setConfirming(false),
            onError: () => {
              removed.current = false;
              setRemoveError("We couldn't remove this mood. Try again.");
            },
          });
        }}
      >
        <p>Days you marked {color.label} will lose their colour. Their notes stay.</p>
      </ConfirmDialog>
    </li>
  );
}
