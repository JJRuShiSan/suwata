import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, todayIn } from "@/lib/calendar";
import { TASK_LIMITS } from "@/lib/tasks";
import { createTask, deleteTask, listTasks, updateTask } from "./tasks.service";

/**
 * Integration test against the real database (npm run test:int).
 * Creates two throwaway auth users and deletes them afterwards (their tasks go with the cascade).
 */

const admin = postgres(process.env.DIRECT_URL!, { max: 1, onnotice: () => {} });
const gail = randomUUID();
const hugo = randomUUID();
const TZ = "Asia/Manila";

async function createAuthUser(id: string) {
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.invalid`}, ${admin.json({ timezone: TZ })}, now(), now())`;
}

const add = (userId: string, title: string, extra: { dueDate?: string | null; parentId?: string } = {}) =>
  createTask(userId, { clientId: randomUUID(), title, ...extra });

beforeAll(async () => {
  await createAuthUser(gail);
  await createAuthUser(hugo);
});

afterAll(async () => {
  await admin`delete from auth.users where id in (${gail}, ${hugo})`;
  await admin.end();
});

describe("tasks.service (database)", () => {
  it("adds tasks once per clientId, in order, each with its sub-tasks", async () => {
    const today = todayIn(TZ);
    const clientId = randomUUID();
    const first = await createTask(gail, { clientId, title: "Pack", dueDate: today });
    await expect(createTask(gail, { clientId, title: "Pack again" })).resolves.toEqual(first);

    const second = await add(gail, "Call mum");
    const socks = await add(gail, "Socks", { parentId: first.id });
    const charger = await add(gail, "Charger", { parentId: first.id });

    const list = await listTasks(gail);
    expect(list.map((t) => t.title)).toEqual(["Pack", "Call mum"]);
    expect(list[0]).toMatchObject({ dueDate: today, done: false });
    expect(list[0].subtasks.map((s) => s.id)).toEqual([socks.id, charger.id]);
    expect(list[1]).toMatchObject({ id: second.id, subtasks: [] });
    expect(await listTasks(hugo)).toEqual([]);
  });

  it("keeps sub-tasks one level deep, plain, and under the member's own tasks", async () => {
    const task = await add(gail, "Trip");
    const sub = await add(gail, "Tickets", { parentId: task.id });
    await expect(add(gail, "Deeper", { parentId: sub.id })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(add(hugo, "Sneaky", { parentId: task.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(updateTask(gail, sub.id, { dueDate: todayIn(TZ) })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });

    // The database holds the same rules on its own.
    await expect(
      admin`insert into public.tasks (user_id, client_id, parent_id, title)
            values (${gail}, ${randomUUID()}, ${sub.id}, 'Deeper')`,
    ).rejects.toMatchObject({ code: "23514" });
    await expect(
      admin`insert into public.tasks (user_id, client_id, parent_id, title)
            values (${hugo}, ${randomUUID()}, ${task.id}, 'Sneaky')`,
    ).rejects.toMatchObject({ code: "23503" });
  });

  it(`keeps at most ${TASK_LIMITS.maxSubtasks} sub-tasks under one task`, async () => {
    const task = await add(gail, "Big list");
    await admin`
      insert into public.tasks (user_id, client_id, parent_id, title, position)
      select ${gail}, gen_random_uuid(), ${task.id}, 'Line ' || n, n
      from generate_series(1, ${TASK_LIMITS.maxSubtasks}) n`;
    await expect(add(gail, "One more", { parentId: task.id })).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("ticks, renames, describes and dates a task, and only the owner can", async () => {
    const task = await add(gail, "Write");
    const tomorrow = addDays(todayIn(TZ), 1);
    await expect(
      updateTask(gail, task.id, { title: "Write a page", description: "Before bed", dueDate: tomorrow, done: true }),
    ).resolves.toMatchObject({ title: "Write a page", description: "Before bed", dueDate: tomorrow, done: true });
    await expect(updateTask(gail, task.id, { description: null, dueDate: null, done: false })).resolves.toMatchObject({
      description: null,
      dueDate: null,
      done: false,
    });
    await expect(updateTask(hugo, task.id, { done: true })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("shows tasks finished today, and hides those finished on an earlier day", async () => {
    const today = await add(gail, "Done today");
    const before = await add(gail, "Done before");
    await updateTask(gail, today.id, { done: true });
    await updateTask(gail, before.id, { done: true });
    await admin`update public.tasks set completed_at = now() - interval '2 days' where id = ${before.id}`;

    const ids = (await listTasks(gail)).map((t) => t.id);
    expect(ids).toContain(today.id);
    expect(ids).not.toContain(before.id);
  });

  it("removes a task with its sub-tasks, or one sub-task, for the owner only", async () => {
    const task = await add(gail, "Clean");
    const a = await add(gail, "Desk", { parentId: task.id });
    const b = await add(gail, "Floor", { parentId: task.id });

    await expect(deleteTask(hugo, task.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await deleteTask(gail, a.id);
    expect((await listTasks(gail)).find((t) => t.id === task.id)?.subtasks.map((s) => s.id)).toEqual([b.id]);

    await deleteTask(gail, task.id);
    expect((await listTasks(gail)).map((t) => t.id)).not.toContain(task.id);
    const [row] = await admin`select deleted_at from public.tasks where id = ${b.id}`;
    expect(row.deleted_at).not.toBeNull();
    await expect(deleteTask(gail, task.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
