"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { SpinnerIcon } from "@/components/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSessionUser } from "@/hooks/use-session-user";
import { useCreateTask, useTasks, useUpdateTask } from "@/hooks/use-tasks";
import { formatLocalDate, todayIn, type LocalDate } from "@/lib/calendar";
import { TASK_LIMITS, formatDue, isOverdue, splitTasks } from "@/lib/tasks";
import { useTodoStore } from "@/stores/todo.store";
import type { Task } from "@/types/tasks";
import { CompleteOffer, DeleteTaskDialog, SubtaskChecklist, primaryButton, textLinkClass } from "./task-bits";
import { TaskEditor } from "./task-editor";
import { TaskMenu, type MenuItem } from "./task-menu";

const mutedClass = "text-base text-ink-muted";
/** Same breakpoint as Tailwind's lg: the detail panel sits beside the list from here up. */
const WIDE = "(min-width: 64rem)";

/** To-Do (README → To-Do): the TODAY list on the left, the open task's details on the right. */
export function TodoBoard() {
  const { data: me } = useSessionUser();
  const today = me ? todayIn(me.timezone) : null;
  const tasks = useTasks();
  const selectedId = useTodoStore((s) => s.selectedId);
  const select = useTodoStore((s) => s.select);
  const wide = useMediaQuery(WIDE);

  const list = tasks.data ?? [];
  const selected = list.find((t) => t.id === selectedId) ?? null;

  // A task that's gone (deleted here or elsewhere) closes its panel.
  useEffect(() => {
    if (tasks.data && selectedId && !tasks.data.some((t) => t.id === selectedId)) select(null);
  }, [tasks.data, selectedId, select]);

  const split = today ? splitTasks(list, today) : { today: [], later: [] };

  return (
    <div className="mx-auto max-w-[90rem] px-4 py-6 md:px-6 md:py-8 lg:px-10">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,30rem)] lg:gap-12">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-semibold tracking-wide text-ink uppercase md:text-4xl">Today</h1>
          {today && <p className="mt-1 text-base text-ink-muted">{formatLocalDate(today, "weekdayDate")}</p>}

          {!today || tasks.isPending ? (
            <p className={`mt-8 ${mutedClass}`} aria-busy="true">
              Loading your tasks…
            </p>
          ) : tasks.isError ? (
            <p className="mt-8 text-base text-danger">
              We couldn&rsquo;t load your tasks.{" "}
              <button type="button" onClick={() => tasks.refetch()} className={`py-2 ${textLinkClass}`}>
                Try again
              </button>
            </p>
          ) : (
            <>
              <TaskList
                label="Today's tasks"
                tasks={split.today}
                today={today}
                wide={wide}
                empty="Nothing for today yet. Add your first task below."
              />
              <AddTaskForm today={today} />

              {split.later.length > 0 && (
                <section aria-labelledby="todo-later" className="mt-12">
                  <h2 id="todo-later" className="font-display text-2xl font-semibold tracking-wide text-ink uppercase">
                    Later
                  </h2>
                  <TaskList label="Later tasks" tasks={split.later} today={today} wide={wide} />
                </section>
              )}
            </>
          )}
        </div>

        {wide && today && (
          <aside
            aria-label="Task details"
            className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-card border border-border bg-surface p-6 lg:mt-14"
          >
            {selected ? (
              <TaskEditor key={selected.id} task={selected} today={today} />
            ) : (
              <p className={mutedClass}>Pick a task to see its description and sub-tasks, and to change them.</p>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

function TaskList({
  label,
  tasks,
  today,
  wide,
  empty,
}: {
  label: string;
  tasks: readonly Task[];
  today: LocalDate;
  wide: boolean;
  empty?: string;
}) {
  const selectedId = useTodoStore((s) => s.selectedId);
  if (tasks.length === 0 && empty) {
    return <p className={`mt-8 border-y-2 border-accent-line py-4 ${mutedClass}`}>{empty}</p>;
  }
  return (
    <ul aria-label={label} className="mt-6 border-t-2 border-accent-line">
      {tasks.map((t) => (
        <TaskRow key={t.id} task={t} today={today} wide={wide} open={t.id === selectedId} />
      ))}
    </ul>
  );
}

function TaskRow({ task, today, wide, open }: { task: Task; today: LocalDate; wide: boolean; open: boolean }) {
  const { mutate: update } = useUpdateTask();
  const toggle = useTodoStore((s) => s.toggle);
  const select = useTodoStore((s) => s.select);
  const offer = useTodoStore((s) => s.offer);
  const [deleting, setDeleting] = useState(false);
  const detailsId = useId();
  const overdue = isOverdue(task, today);
  const subsDone = task.subtasks.filter((s) => s.done).length;

  const meta = [
    task.dueDate && task.dueDate !== today
      ? overdue
        ? `Was due ${formatDue(task.dueDate, today)}`
        : formatDue(task.dueDate, today)
      : null,
    task.subtasks.length > 0 ? `${subsDone} of ${task.subtasks.length} sub-tasks` : null,
  ].filter(Boolean);

  const items: MenuItem[] = [
    { label: "Edit", onSelect: () => select(task.id, true) },
    ...(task.dueDate !== today
      ? [{ label: "Move to today", onSelect: () => update({ id: task.id, dueDate: today }) }]
      : []),
    ...(task.dueDate ? [{ label: "Remove due date", onSelect: () => update({ id: task.id, dueDate: null }) }] : []),
    { label: "Delete…", danger: true, onSelect: () => setDeleting(true) },
  ];

  return (
    <li className="border-b-2 border-accent-line">
      <div className="flex items-center gap-1 py-1 sm:gap-2">
        <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
          <Checkbox
            checked={task.done}
            onChange={(e) => {
              update({ id: task.id, done: e.target.checked });
              offer(null);
            }}
            aria-label={`Done: ${task.title}`}
          />
        </label>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? detailsId : undefined}
          onClick={() => toggle(task.id)}
          className={
            "min-w-0 flex-1 rounded-control py-2 text-left " +
            "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
          }
        >
          <span
            className={
              "block font-display text-2xl leading-snug break-words " +
              (task.done ? "text-ink-muted line-through" : "text-ink") +
              (open ? " font-semibold" : "")
            }
          >
            {task.title}
          </span>
          {meta.length > 0 && <span className="block text-sm text-ink-muted">{meta.join(" · ")}</span>}
        </button>
        {overdue && (
          <button
            type="button"
            onClick={() => update({ id: task.id, dueDate: today })}
            className={`shrink-0 py-2 text-sm ${textLinkClass}`}
          >
            <span className="sm:hidden">To today</span>
            <span className="hidden sm:inline">Move to today</span>
          </button>
        )}
        <TaskMenu label={`More for ${task.title}`} items={items} />
      </div>

      {open && (
        <div
          id={detailsId}
          className={wide ? "pb-4 pl-12 sm:pl-14" : "mb-4 rounded-card border border-border bg-surface p-4"}
        >
          {wide ? <TaskSummary task={task} /> : <TaskEditor task={task} today={today} inline />}
        </div>
      )}

      <DeleteTaskDialog task={task} open={deleting} onClose={() => setDeleting(false)} />
    </li>
  );
}

/** Under an open task on wide screens: its description and sub-tasks (changed in the panel). */
function TaskSummary({ task }: { task: Task }) {
  const empty = !task.description && task.subtasks.length === 0;
  return (
    <div className="flex flex-col gap-3">
      {task.description && <p className="text-lg whitespace-pre-wrap text-ink-muted">{task.description}</p>}
      {task.subtasks.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-ink">Sub-tasks:</h3>
          <SubtaskChecklist task={task} />
        </div>
      )}
      {empty && <p className={mutedClass}>No description or sub-tasks yet. Add them in the panel.</p>}
      <CompleteOffer task={task} />
    </div>
  );
}

function AddTaskForm({ today }: { today: LocalDate }) {
  const id = useId();
  const { mutate: create, isPending } = useCreateTask();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = title.trim();
    if (!next || isPending) return;
    setError(null);
    create(
      { clientId: crypto.randomUUID(), title: next, dueDate: today },
      {
        onSuccess: () => {
          setTitle("");
          setAdded(`Added “${next}”.`);
        },
        onError: () => setError("We couldn't add that task. Try again."),
      },
    );
  }

  return (
    <form onSubmit={submit} className="mt-6">
      <label htmlFor={id} className="text-lg font-semibold text-ink">
        Add a task for today
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          value={title}
          maxLength={TASK_LIMITS.titleMax}
          onChange={(e) => {
            setTitle(e.target.value);
            setAdded("");
          }}
          placeholder="e.g. Water the plants"
          className={
            "h-11 min-w-0 flex-1 rounded-control border border-border-strong bg-surface px-3 text-base text-ink placeholder:text-ink-subtle " +
            "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
          }
        />
        <button type="submit" disabled={isPending} aria-busy={isPending || undefined} className={primaryButton}>
          {isPending && <SpinnerIcon className="size-4" />}
          Add
        </button>
      </div>
      <div role="alert" aria-atomic="true">
        {error && <p className="mt-1 text-sm font-semibold text-danger">{error}</p>}
      </div>
      <p role="status" aria-live="polite" className="mt-1 text-sm text-ink-muted">
        {added}
      </p>
    </form>
  );
}
