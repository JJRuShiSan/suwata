"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Task, TaskRecord } from "@/types/tasks";
import type { CreateTaskInput, UpdateTaskInput } from "@/validators/tasks.validator";

export const taskKeys = { all: ["tasks"] as const };

/** The member's open tasks and those finished today, each with its sub-tasks. */
export function useTasks() {
  return useQuery({
    queryKey: taskKeys.all,
    queryFn: ({ signal }) => api.get<Task[]>("/api/tasks", { signal }),
  });
}

/** The list with a newly created task or sub-task added (once, at the end). */
export function withCreatedTask(list: readonly Task[], record: TaskRecord): Task[] {
  if (record.parentId === null) {
    if (list.some((t) => t.id === record.id)) return [...list];
    const { id, title, description, dueDate, done } = record;
    return [...list, { id, title, description, dueDate, done, subtasks: [] }];
  }
  return list.map((t) =>
    t.id !== record.parentId || t.subtasks.some((s) => s.id === record.id)
      ? t
      : { ...t, subtasks: [...t.subtasks, { id: record.id, title: record.title, done: record.done }] },
  );
}

/** The list with one task or sub-task changed. An empty description counts as none. */
export function withTaskChanges(list: readonly Task[], id: string, changes: UpdateTaskInput): Task[] {
  const { description, ...rest } = changes;
  const tidy = description === undefined ? rest : { ...rest, description: description?.trim() || null };
  return list.map((t) => {
    if (t.id === id) return { ...t, ...tidy };
    if (!t.subtasks.some((s) => s.id === id)) return t;
    const { title, done } = changes;
    return {
      ...t,
      subtasks: t.subtasks.map((s) =>
        s.id === id ? { ...s, ...(title !== undefined && { title }), ...(done !== undefined && { done }) } : s,
      ),
    };
  });
}

/** The list without a task (and its sub-tasks) or without one sub-task. */
export function withoutTask(list: readonly Task[], id: string): Task[] {
  return list
    .filter((t) => t.id !== id)
    .map((t) => (t.subtasks.some((s) => s.id === id) ? { ...t, subtasks: t.subtasks.filter((s) => s.id !== id) } : t));
}

/** Add a task or sub-task. The caller makes one clientId per add, so a retry never doubles it. */
export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => api.post<TaskRecord>("/api/tasks", input),
    onSuccess: (record) => queryClient.setQueryData<Task[]>(taskKeys.all, (list = []) => withCreatedTask(list, record)),
  });
}

/** Change a task or sub-task. Optimistic, so ticks and edits show at once. */
export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...changes }: UpdateTaskInput & { id: string }) =>
      api.patch<TaskRecord>(`/api/tasks/${id}`, changes),
    onMutate: async ({ id, ...changes }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const before = queryClient.getQueryData<Task[]>(taskKeys.all);
      queryClient.setQueryData<Task[]>(taskKeys.all, (list) => list && withTaskChanges(list, id, changes));
      return { before };
    },
    onError: (_err, _vars, context) => queryClient.setQueryData(taskKeys.all, context?.before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeys.all }),
  });
}

/**
 * Remove a task (with its sub-tasks) or a sub-task. Not optimistic: the confirm dialog
 * stays open until the server agrees, so a failure can be shown where it was asked.
 */
export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/tasks/${id}`),
    onSuccess: (_data, id) => {
      queryClient.setQueryData<Task[]>(taskKeys.all, (list) => list && withoutTask(list, id));
      return queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}
