import "server-only";
import { and, asc, count, eq, inArray, isNull, max, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { userTimezone } from "./users.service";
import { todayIn } from "@/lib/calendar";
import { AppError, notFound } from "@/lib/api/errors";
import { TASK_LIMITS } from "@/lib/tasks";
import type { TaskRow } from "@/types/db";
import type { Task, TaskRecord } from "@/types/tasks";
import type { CreateTaskData, UpdateTaskData } from "@/validators/tasks.validator";

/**
 * The signed-in member's own tasks. Every query is scoped to `userId`, which the route
 * handler takes from the verified session, and skips soft-deleted rows.
 */

const taskNotFound = () => notFound("We couldn't find that task.");

function toRecord(row: TaskRow): TaskRecord {
  return {
    id: row.id,
    parentId: row.parentId,
    title: row.title,
    description: row.description,
    dueDate: row.dueLocalDate,
    done: row.completedAt !== null,
  };
}

/**
 * The member's list: open tasks, plus tasks finished today (they stay, struck through,
 * until the day ends in the member's timezone). Each with its live sub-tasks, in order.
 */
export async function listTasks(userId: string): Promise<Task[]> {
  const tz = await userTimezone(userId);
  const today = todayIn(tz);
  const parents = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        isNull(tasks.deletedAt),
        isNull(tasks.parentId),
        or(isNull(tasks.completedAt), sql`(${tasks.completedAt} at time zone ${tz})::date = ${today}::date`),
      ),
    )
    .orderBy(asc(tasks.position), asc(tasks.createdAt));
  if (parents.length === 0) return [];

  const children = await db
    .select()
    .from(tasks)
    .where(
      and(
        eq(tasks.userId, userId),
        isNull(tasks.deletedAt),
        inArray(
          tasks.parentId,
          parents.map((p) => p.id),
        ),
      ),
    )
    .orderBy(asc(tasks.position), asc(tasks.createdAt));

  return parents.map((p) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    dueDate: p.dueLocalDate,
    done: p.completedAt !== null,
    subtasks: children
      .filter((c) => c.parentId === p.id)
      .map((c) => ({ id: c.id, title: c.title, done: c.completedAt !== null })),
  }));
}

async function findLive(userId: string, id: string): Promise<TaskRow> {
  const [row] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId), isNull(tasks.deletedAt)))
    .limit(1);
  if (!row) throw taskNotFound();
  return row;
}

/**
 * Add a task (or, with parentId, a sub-task at the end of that task's list). Idempotent:
 * the same clientId returns what was already created.
 */
export async function createTask(userId: string, input: CreateTaskData): Promise<TaskRecord> {
  const [already] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.clientId, input.clientId)))
    .limit(1);
  if (already) {
    if (already.deletedAt) throw taskNotFound();
    return toRecord(already);
  }

  const parentId = input.parentId ?? null;
  // One transaction, with the parent locked: two sub-tasks added at once can't pass the
  // limit together, and the parent can't be deleted in between.
  const created = await db.transaction(async (tx) => {
    if (parentId) {
      const [parent] = await tx
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, parentId), eq(tasks.userId, userId), isNull(tasks.deletedAt)))
        .for("update")
        .limit(1);
      if (!parent) throw taskNotFound();
      if (parent.parentId) throw new AppError("VALIDATION_ERROR", "A sub-task can't have sub-tasks of its own.");
      const [{ n }] = await tx
        .select({ n: count() })
        .from(tasks)
        .where(and(eq(tasks.userId, userId), eq(tasks.parentId, parentId), isNull(tasks.deletedAt)));
      if (n >= TASK_LIMITS.maxSubtasks) {
        throw new AppError("VALIDATION_ERROR", `A task can have up to ${TASK_LIMITS.maxSubtasks} sub-tasks.`);
      }
    }

    const [{ last }] = await tx
      .select({ last: max(tasks.position) })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), parentId ? eq(tasks.parentId, parentId) : isNull(tasks.parentId)));

    const [row] = await tx
      .insert(tasks)
      .values({
        userId,
        clientId: input.clientId,
        parentId,
        title: input.title,
        dueLocalDate: parentId ? null : (input.dueDate ?? null),
        position: (last ?? -1) + 1,
      })
      .onConflictDoNothing({ target: [tasks.userId, tasks.clientId] })
      .returning();
    return row;
  });
  if (created) return toRecord(created);

  // Another request with the same clientId won the race.
  const [existing] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.clientId, input.clientId)))
    .limit(1);
  if (!existing || existing.deletedAt) throw taskNotFound();
  return toRecord(existing);
}

/** Rename, describe, date, or tick off a task or sub-task. */
export async function updateTask(userId: string, id: string, changes: UpdateTaskData): Promise<TaskRecord> {
  const row = await findLive(userId, id);
  if (row.parentId && (changes.description || changes.dueDate)) {
    throw new AppError("VALIDATION_ERROR", "A sub-task is just a line: it has no description or due date.");
  }

  const [updated] = await db
    .update(tasks)
    .set({
      title: changes.title,
      description: changes.description,
      dueLocalDate: changes.dueDate,
      // Ticking an already-done task keeps when it was first done.
      completedAt:
        changes.done === undefined ? undefined : changes.done ? sql`coalesce(${tasks.completedAt}, now())` : null,
    })
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId), isNull(tasks.deletedAt)))
    .returning();
  if (!updated) throw taskNotFound();
  return toRecord(updated);
}

/** Remove a task (soft delete), together with its sub-tasks. */
export async function deleteTask(userId: string, id: string): Promise<void> {
  const removed = await db
    .update(tasks)
    .set({ deletedAt: sql`now()` })
    .where(and(eq(tasks.userId, userId), isNull(tasks.deletedAt), or(eq(tasks.id, id), eq(tasks.parentId, id))))
    .returning({ id: tasks.id });
  if (!removed.some((r) => r.id === id)) throw taskNotFound();
}
