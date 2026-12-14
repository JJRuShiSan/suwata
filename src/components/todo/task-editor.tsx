"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import { PenIcon, PlusIcon, SpinnerIcon, TrashIcon } from "@/components/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useCreateTask, useDeleteTask, useUpdateTask } from "@/hooks/use-tasks";
import { isLocalDate, type LocalDate } from "@/lib/calendar";
import { TASK_LIMITS } from "@/lib/tasks";
import { useTodoStore } from "@/stores/todo.store";
import type { Subtask, Task } from "@/types/tasks";
import { CompleteOffer, DeleteTaskDialog, primaryButton, textLinkClass, useTickSubtask } from "./task-bits";

/** How long the description waits after the last keystroke before saving. */
const DESCRIPTION_SAVE_DELAY_MS = 800;

const fieldClass =
  "rounded-control border border-border-strong bg-surface px-3 text-base text-ink placeholder:text-ink-subtle " +
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus";
const labelClass = "text-lg font-semibold text-ink";
const iconButton =
  "grid size-11 shrink-0 place-items-center rounded-control text-ink-muted transition-colors duration-150 hover:bg-accent hover:text-on-accent " +
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus";

/** The detail panel: name, due date, description and sub-tasks of one task. */
export function TaskEditor({ task, today, inline = false }: { task: Task; today: LocalDate; inline?: boolean }) {
  const [deleting, setDeleting] = useState(false);
  return (
    <section aria-label={`Details of ${task.title}`} className="flex flex-col gap-6">
      <div>
        <TitleField task={task} inline={inline} />
        {!inline && <div aria-hidden="true" className="mt-1 h-[3px] w-full rounded-full bg-accent-line" />}
      </div>
      <DueField task={task} today={today} />
      <DescriptionField task={task} />
      {/* Beside the list, the open row already offers to finish the task; inline, this does. */}
      <SubtasksField task={task} offer={inline} />
      <div className="border-t border-border pt-4">
        <button
          type="button"
          onClick={() => setDeleting(true)}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-danger underline-offset-4 hover:underline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <TrashIcon className="size-4" />
          Delete task
        </button>
      </div>
      <DeleteTaskDialog task={task} open={deleting} onClose={() => setDeleting(false)} />
    </section>
  );
}

/** A name field: saves on Enter or leaving it; Escape puts the saved name back. */
function useNameField(saved: string, onSave: (value: string) => void) {
  const [value, setValue] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  // A rename that comes back from the server (or a rollback) shows here too.
  const [last, setLast] = useState(saved);
  if (saved !== last) {
    setLast(saved);
    setValue(saved);
  }
  function commit() {
    const next = value.trim();
    if (next === saved) return setValue(saved);
    if (next === "") {
      setValue(saved);
      return setError("A task needs a name. We kept the old one.");
    }
    setError(null);
    onSave(next);
  }
  return {
    value,
    error,
    setError,
    inputProps: {
      value,
      maxLength: TASK_LIMITS.titleMax,
      onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValue(e.target.value),
      onBlur: commit,
      onKeyDown: (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (e.key === "Enter") {
          e.preventDefault(); // a name is one line, even in a wrapping field
          e.currentTarget.blur();
        }
        if (e.key === "Escape") {
          setValue(saved);
          setError(null);
        }
      },
    },
  };
}

function TitleField({ task, inline }: { task: Task; inline: boolean }) {
  const id = useId();
  const errorId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const { mutate: update } = useUpdateTask();
  const focusId = useTodoStore((s) => s.focusId);
  const focused = useTodoStore((s) => s.focused);
  const name = useNameField(task.title, (title) =>
    update({ id: task.id, title }, { onError: () => name.setError("We couldn't rename this task. Try again.") }),
  );

  // "Edit" in the task's menu brings the member straight to its name.
  useEffect(() => {
    if (focusId !== task.id) return;
    input.current?.focus();
    input.current?.select();
    focused();
  }, [focusId, task.id, focused]);

  // Browsers without field-sizing: grow the field to fit the whole name.
  useEffect(() => {
    const el = input.current;
    if (!el || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [name.value]);

  return (
    <div>
      <label htmlFor={id} className={inline ? "text-lg font-semibold text-ink" : "sr-only"}>
        Name
      </label>
      <div className={"flex items-center gap-1" + (inline ? " mt-2" : "")}>
        <textarea
          ref={input}
          id={id}
          rows={1}
          {...name.inputProps}
          aria-invalid={name.error ? true : undefined}
          aria-describedby={name.error ? errorId : undefined}
          className={
            "field-sizing-content w-full min-w-0 flex-1 resize-none overflow-hidden rounded-control border bg-surface px-2 py-1.5 break-words " +
            "hover:border-border-strong focus:border-border-strong focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus " +
            (inline
              ? "min-h-11 border-border-strong text-lg text-ink"
              : "min-h-14 border-transparent font-display text-2xl leading-snug font-semibold text-ink md:text-3xl")
          }
        />
        {/* The pencil is a way in: tapping it puts the cursor in the name. */}
        <label htmlFor={id} className="grid size-11 shrink-0 cursor-text place-items-center text-ink-muted">
          <PenIcon className="size-5" />
          <span className="sr-only">Edit the name</span>
        </label>
      </div>
      <div role="alert" aria-atomic="true">
        {name.error && (
          <p id={errorId} className="mt-1 text-sm font-semibold text-danger">
            {name.error}
          </p>
        )}
      </div>
    </div>
  );
}

function DueField({ task, today }: { task: Task; today: LocalDate }) {
  const id = useId();
  const { mutate: update, isError } = useUpdateTask();
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        Due
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <input
          id={id}
          type="date"
          value={task.dueDate ?? ""}
          onChange={(e) => {
            const value = e.target.value;
            if (value === "") update({ id: task.id, dueDate: null });
            // Typing a year sends 0002, 0020, 0202… on the way to 2026: wait for a real year.
            else if (isLocalDate(value) && Number(value.slice(0, 4)) >= 1900) update({ id: task.id, dueDate: value });
          }}
          className={`h-11 ${fieldClass}`}
        />
        {task.dueDate !== today && (
          <button
            type="button"
            onClick={() => update({ id: task.id, dueDate: today })}
            className={`py-2 ${textLinkClass}`}
          >
            Today
          </button>
        )}
        {task.dueDate !== null && (
          <button
            type="button"
            onClick={() => update({ id: task.id, dueDate: null })}
            className={`py-2 ${textLinkClass}`}
          >
            No date
          </button>
        )}
      </div>
      {task.dueDate === null && <p className="mt-1 text-sm text-ink-muted">Tasks with no date stay on Today.</p>}
      <div role="alert" aria-atomic="true">
        {isError && (
          <p className="mt-1 text-sm font-semibold text-danger">We couldn&rsquo;t change the date. Try again.</p>
        )}
      </div>
    </div>
  );
}

/** Saved a moment after typing stops, when leaving the field, and when the panel closes. */
function DescriptionField({ task }: { task: Task }) {
  const id = useId();
  const statusId = useId();
  const { mutate: update } = useUpdateTask();
  const saved = task.description ?? "";
  const [text, setText] = useState(saved);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const lastSaved = useRef(saved);
  // A newer saved description (e.g. one typed just before this field reopened) shows
  // here, unless the member has unsaved typing of their own.
  const [seen, setSeen] = useState(saved);
  if (saved !== seen) {
    setSeen(saved);
    if (text.trim() === seen.trim()) setText(saved);
  }
  useEffect(() => {
    if (text.trim() === saved.trim()) lastSaved.current = saved;
  }, [text, saved]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const left = TASK_LIMITS.descriptionMax - text.length;

  function save(value: string) {
    clearTimeout(timer.current);
    const next = value.trim();
    if (next === lastSaved.current.trim()) return;
    setStatus("saving");
    update(
      { id: task.id, description: next === "" ? null : next },
      {
        onSuccess: () => {
          lastSaved.current = next;
          setStatus("saved");
        },
        onError: () => setStatus("error"),
      },
    );
  }

  const latest = useRef({ save, text });
  useEffect(() => {
    latest.current = { save, text };
  });
  useEffect(() => () => latest.current.save(latest.current.text), []);

  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        Description
      </label>
      <textarea
        id={id}
        rows={5}
        value={text}
        maxLength={TASK_LIMITS.descriptionMax}
        aria-describedby={statusId}
        placeholder="What needs doing, and anything to remember"
        onChange={(e) => {
          const value = e.target.value;
          setText(value);
          setStatus("idle");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => save(value), DESCRIPTION_SAVE_DELAY_MS);
        }}
        onBlur={() => save(text)}
        className={`mt-2 block w-full resize-y py-2 leading-relaxed ${fieldClass}`}
      />
      <p
        id={statusId}
        role="status"
        aria-live="polite"
        className={"mt-1 min-h-5 text-sm " + (status === "error" ? "font-semibold text-danger" : "text-ink-muted")}
      >
        {status === "saving"
          ? "Saving…"
          : status === "saved"
            ? "Saved"
            : status === "error"
              ? "Couldn't save the description. Check your connection."
              : left <= 100
                ? `${left} characters left`
                : ""}
      </p>
    </div>
  );
}

function SubtasksField({ task, offer }: { task: Task; offer: boolean }) {
  const { mutateAsync: remove } = useDeleteTask();
  const [on, setOn] = useState(task.subtasks.length > 0);
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const count = task.subtasks.length;
  const shown = on || count > 0;

  async function removeAll() {
    setRemoving(true);
    setError(null);
    try {
      await Promise.all(task.subtasks.map((s) => remove(s.id)));
      setOn(false);
      setConfirming(false);
    } catch {
      setError("We couldn't remove every sub-task. Try again.");
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div>
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
        <Checkbox
          checked={shown}
          onChange={(e) => (e.target.checked ? setOn(true) : count > 0 ? setConfirming(true) : setOn(false))}
        />
        <span className={labelClass}>Sub-tasks</span>
      </label>

      {shown && (
        <div className="mt-1 pl-1">
          {count > 0 && (
            <ul className="flex flex-col gap-1" aria-label={`Sub-tasks of ${task.title}`}>
              {task.subtasks.map((s) => (
                <SubtaskRow key={s.id} task={task} sub={s} />
              ))}
            </ul>
          )}
          <AddSubtask task={task} />
          {offer && <CompleteOffer task={task} />}
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        title={`Remove ${count} ${count === 1 ? "sub-task" : "sub-tasks"}?`}
        confirmLabel="Remove them"
        danger
        pending={removing}
        error={error}
        onCancel={() => {
          setError(null);
          setConfirming(false);
        }}
        onConfirm={removeAll}
      >
        Turning sub-tasks off takes them off &ldquo;{task.title}&rdquo;.
      </ConfirmDialog>
    </div>
  );
}

function SubtaskRow({ task, sub }: { task: Task; sub: Subtask }) {
  const tick = useTickSubtask(task);
  const { mutate: update } = useUpdateTask();
  const { mutate: remove, isPending: removing } = useDeleteTask();
  const errorId = useId();
  const name = useNameField(sub.title, (title) =>
    update({ id: sub.id, title }, { onError: () => name.setError("We couldn't rename this sub-task. Try again.") }),
  );

  return (
    <li>
      <div className="flex items-center gap-2">
        <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
          <Checkbox
            checked={sub.done}
            onChange={(e) => tick(sub, e.target.checked)}
            aria-label={`Done: ${sub.title}`}
          />
        </label>
        <input
          {...name.inputProps}
          aria-label={`Sub-task name, ${sub.title}`}
          aria-invalid={name.error ? true : undefined}
          aria-describedby={name.error ? errorId : undefined}
          className={
            "h-11 min-w-0 flex-1 rounded-control border border-border-strong bg-surface px-2 text-lg " +
            "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus " +
            (sub.done ? "text-ink-muted line-through" : "text-ink")
          }
        />
        <button
          type="button"
          disabled={removing}
          onClick={() =>
            remove(sub.id, { onError: () => name.setError("We couldn't remove this sub-task. Try again.") })
          }
          aria-label={`Remove sub-task ${sub.title}`}
          className={iconButton + " disabled:cursor-wait"}
        >
          {removing ? <SpinnerIcon className="size-4" /> : <TrashIcon className="size-4" />}
        </button>
      </div>
      <div role="alert" aria-atomic="true">
        {name.error && (
          <p id={errorId} className="mt-1 pl-14 text-sm font-semibold text-danger">
            {name.error}
          </p>
        )}
      </div>
    </li>
  );
}

function AddSubtask({ task }: { task: Task }) {
  const id = useId();
  const { mutate: create, isPending } = useCreateTask();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const full = task.subtasks.length >= TASK_LIMITS.maxSubtasks;

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = title.trim();
    if (!next || isPending) return;
    setError(null);
    create(
      { clientId: crypto.randomUUID(), title: next, parentId: task.id },
      {
        onSuccess: () => setTitle(""),
        onError: () => setError("We couldn't add that sub-task. Try again."),
      },
    );
  }

  if (full) {
    return <p className="mt-2 text-base text-ink-muted">A task can have up to {TASK_LIMITS.maxSubtasks} sub-tasks.</p>;
  }

  return (
    <form onSubmit={submit} className="mt-1">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center text-accent-strong">
          <PlusIcon className="size-5" />
        </span>
        <label htmlFor={id} className="sr-only">
          New sub-task
        </label>
        <input
          id={id}
          value={title}
          maxLength={TASK_LIMITS.titleMax}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a sub-task"
          className={`h-11 min-w-0 flex-1 text-lg ${fieldClass}`}
        />
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending || undefined}
          className={primaryButton + " px-4"}
        >
          {isPending && <SpinnerIcon className="size-4" />}
          Add
        </button>
      </div>
      <div role="alert" aria-atomic="true">
        {error && <p className="mt-1 pl-14 text-sm font-semibold text-danger">{error}</p>}
      </div>
    </form>
  );
}
