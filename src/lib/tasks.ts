import { addDays, compareLocalDates, formatLocalDate, type LocalDate } from "@/lib/calendar";
import type { Task } from "@/types/tasks";

export const TASK_LIMITS = {
  titleMax: 200,
  descriptionMax: 2000,
  /** Sub-tasks under one task. */
  maxSubtasks: 30,
} as const;

/** How far ahead the calendar's Upcoming tasks look, in days. */
export const UPCOMING_DAYS = 7;

/** An open task whose due day has passed. */
export function isOverdue(task: Pick<Task, "done" | "dueDate">, today: LocalDate): boolean {
  return !task.done && task.dueDate !== null && compareLocalDates(task.dueDate, today) < 0;
}

const byDueDate = (a: Task, b: Task) => compareLocalDates(a.dueDate ?? "", b.dueDate ?? "");

/**
 * The To-Do page's two lists. Today: tasks due today, overdue or without a date, in the
 * member's order. Later: tasks due after today, soonest first.
 */
export function splitTasks(tasks: readonly Task[], today: LocalDate): { today: Task[]; later: Task[] } {
  const later = tasks.filter((t) => t.dueDate !== null && compareLocalDates(t.dueDate, today) > 0);
  return {
    today: tasks.filter((t) => !later.includes(t)),
    later: [...later].sort(byDueDate),
  };
}

/** The calendar's Reminders: dated tasks due today or earlier, oldest first. */
export function reminders(tasks: readonly Task[], today: LocalDate): Task[] {
  return tasks.filter((t) => t.dueDate !== null && compareLocalDates(t.dueDate, today) <= 0).sort(byDueDate);
}

/** The calendar's Upcoming tasks: due in the next few days (not today), soonest first. */
export function upcoming(tasks: readonly Task[], today: LocalDate, days: number = UPCOMING_DAYS): Task[] {
  const last = addDays(today, days);
  return tasks
    .filter(
      (t) => t.dueDate !== null && compareLocalDates(t.dueDate, today) > 0 && compareLocalDates(t.dueDate, last) <= 0,
    )
    .sort(byDueDate);
}

/** True when a task has sub-tasks and every one is done. */
export function allSubtasksDone(task: Pick<Task, "subtasks">): boolean {
  return task.subtasks.length > 0 && task.subtasks.every((s) => s.done);
}

/** A due day for people: "Today", "Tomorrow", "Yesterday", or e.g. "Tue, Dec 15". */
export function formatDue(due: LocalDate, today: LocalDate): string {
  if (due === today) return "Today";
  if (due === addDays(today, 1)) return "Tomorrow";
  if (due === addDays(today, -1)) return "Yesterday";
  return formatLocalDate(due, "day");
}
