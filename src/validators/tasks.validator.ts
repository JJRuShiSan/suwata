import { z } from "zod";
import { isLocalDate } from "@/lib/calendar";
import { TASK_LIMITS } from "@/lib/tasks";

const titleSchema = z
  .string()
  .trim()
  .min(1, "Give the task a name.")
  .max(TASK_LIMITS.titleMax, `Keep the name under ${TASK_LIMITS.titleMax} characters.`);

const dueDateSchema = z.string().refine(isLocalDate, "Use a date like 2026-12-13.").nullable();

/** POST /api/tasks: a task, or a sub-task when parentId is given. */
export const createTaskSchema = z
  .strictObject({
    clientId: z.uuid(),
    title: titleSchema,
    dueDate: dueDateSchema.optional(),
    parentId: z.uuid().optional(),
  })
  .refine((v) => !(v.parentId && v.dueDate), { message: "A sub-task has no due date.", path: ["dueDate"] });
export type CreateTaskInput = z.input<typeof createTaskSchema>;
export type CreateTaskData = z.output<typeof createTaskSchema>;

/** PATCH /api/tasks/[id]. `null` clears the description or due date; an empty description is none. */
export const updateTaskSchema = z
  .strictObject({
    title: titleSchema.optional(),
    description: z
      .string()
      .trim()
      .max(TASK_LIMITS.descriptionMax, `Keep the description under ${TASK_LIMITS.descriptionMax} characters.`)
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
    dueDate: dueDateSchema.optional(),
    done: z.boolean().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "Nothing to change.");
export type UpdateTaskInput = z.input<typeof updateTaskSchema>;
export type UpdateTaskData = z.output<typeof updateTaskSchema>;
