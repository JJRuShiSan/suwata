import type { LocalDate } from "@/lib/calendar";

/** A sub-task: one checklist line under a task. */
export type Subtask = {
  id: string;
  title: string;
  done: boolean;
};

/** A task on the member's list, with its sub-tasks in order. */
export type Task = {
  id: string;
  title: string;
  description: string | null;
  dueDate: LocalDate | null;
  done: boolean;
  subtasks: Subtask[];
};

/** What POST and PATCH return: one task or sub-task, without nesting. */
export type TaskRecord = {
  id: string;
  parentId: string | null;
  title: string;
  description: string | null;
  dueDate: LocalDate | null;
  done: boolean;
};
