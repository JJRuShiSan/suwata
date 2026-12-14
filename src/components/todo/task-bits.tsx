"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { useDeleteTask, useUpdateTask } from "@/hooks/use-tasks";
import { allSubtasksDone } from "@/lib/tasks";
import { useTodoStore } from "@/stores/todo.store";
import type { Subtask, Task } from "@/types/tasks";

export const textLinkClass =
  "font-semibold text-accent-strong underline decoration-1 underline-offset-4 hover:decoration-2 " +
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus";

export const primaryButton =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-control bg-primary px-5 text-base font-semibold text-on-primary " +
  "transition-colors duration-150 hover:bg-primary-hover active:translate-y-px disabled:cursor-wait " +
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus";

/** Tick a sub-task. Ticking the last open one offers to tick the task too. */
export function useTickSubtask(task: Task) {
  const { mutate: update } = useUpdateTask();
  const offer = useTodoStore((s) => s.offer);
  return (sub: Subtask, done: boolean) => {
    update({ id: sub.id, done });
    const after = task.subtasks.map((s) => (s.id === sub.id ? { ...s, done } : s));
    offer(done && !task.done && allSubtasksDone({ subtasks: after }) ? task.id : null);
  };
}

/** A task's sub-tasks as a checklist. */
export function SubtaskChecklist({ task }: { task: Task }) {
  const tick = useTickSubtask(task);
  return (
    <ul className="flex flex-col" aria-label={`Sub-tasks of ${task.title}`}>
      {task.subtasks.map((s) => (
        <li key={s.id}>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <Checkbox checked={s.done} onChange={(e) => tick(s, e.target.checked)} />
            <span className={"text-lg " + (s.done ? "text-ink-muted line-through" : "text-ink")}>{s.title}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

/** After the last sub-task is ticked: offer to tick the task. The live region is always there. */
export function CompleteOffer({ task }: { task: Task }) {
  const offerId = useTodoStore((s) => s.offerId);
  const offer = useTodoStore((s) => s.offer);
  const { mutate: update } = useUpdateTask();
  const show = offerId === task.id && !task.done && allSubtasksDone(task);

  return (
    <div role="status" aria-live="polite">
      {show && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-control border border-accent-line px-4 py-3">
          <p className="text-base text-ink">All sub-tasks are done. Mark &ldquo;{task.title}&rdquo; done too?</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              className={primaryButton}
              onClick={() => {
                update({ id: task.id, done: true });
                offer(null);
              }}
            >
              Mark done
            </button>
            <button type="button" className={`py-2 ${textLinkClass}`} onClick={() => offer(null)}>
              Not now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Asks before removing a task and its sub-tasks. */
export function DeleteTaskDialog({ task, open, onClose }: { task: Task; open: boolean; onClose: () => void }) {
  const { mutate: remove, isPending } = useDeleteTask();
  const [error, setError] = useState<string | null>(null);
  const subs = task.subtasks.length;

  return (
    <ConfirmDialog
      open={open}
      title={`Delete “${task.title}”?`}
      confirmLabel="Delete task"
      danger
      pending={isPending}
      error={error}
      onCancel={() => {
        setError(null);
        onClose();
      }}
      onConfirm={() =>
        remove(task.id, {
          onSuccess: () => {
            setError(null);
            onClose();
          },
          onError: () => setError("We couldn't delete this task. Try again."),
        })
      }
    >
      {subs > 0
        ? `It comes off your list with its ${subs} ${subs === 1 ? "sub-task" : "sub-tasks"}.`
        : "It comes off your list."}
    </ConfirmDialog>
  );
}
