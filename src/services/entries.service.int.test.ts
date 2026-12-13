import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, todayIn } from "@/lib/calendar";
import { AppError } from "@/lib/api/errors";
import { createEntry, deleteEntry, getMyEntry, getMyStreak, listMyEntries, updateEntry } from "./entries.service";

/**
 * Integration test against the real database (npm run test:int).
 * Creates two throwaway auth users and deletes them afterwards (entries go with the cascade).
 */

const admin = postgres(process.env.DIRECT_URL!, { max: 1, onnotice: () => {} });
const alice = randomUUID();
const bob = randomUUID();
const TZ = "Asia/Manila";

async function createAuthUser(id: string) {
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.invalid`}, ${admin.json({ timezone: TZ })}, now(), now())`;
}

async function addEntry(userId: string, fields: Record<string, unknown>) {
  await admin`insert into public.entries ${admin({ user_id: userId, client_id: randomUUID(), status: "published", ...fields })}`;
}

beforeAll(async () => {
  await createAuthUser(alice);
  await createAuthUser(bob);
});

afterAll(async () => {
  await admin`delete from auth.users where id in (${alice}, ${bob})`;
  await admin.end();
});

describe("entries.service (database)", () => {
  it("lists only my live entries, newest day first, with a plain-text excerpt", async () => {
    await addEntry(alice, { local_date: "2026-12-10", title: "Older", body: "**Bold** start" });
    await addEntry(alice, { local_date: "2026-12-12", title: "Newer", body: "Hello", status: "draft" });
    await addEntry(alice, { local_date: "2026-12-11", title: "Gone", body: "x", deleted_at: new Date() });
    await addEntry(bob, { local_date: "2020-01-01", title: "Bob's", body: "not yours" });

    const list = await listMyEntries(alice, 20);
    expect(list.map((e) => e.title)).toEqual(["Newer", "Older"]);
    expect(list[0]).toMatchObject({ status: "draft", visibility: "private", localDate: "2026-12-12" });
    expect(list[1].excerpt).toBe("Bold start");
    expect(await listMyEntries(alice, 1)).toHaveLength(1);
  });

  it("counts the streak in the member's timezone from published entries only", async () => {
    const today = todayIn(TZ);
    await addEntry(bob, { local_date: today, body: "today" });
    await addEntry(bob, { local_date: addDays(today, -1), body: "yesterday" });
    await addEntry(bob, { local_date: addDays(today, -2), body: "draft only", status: "draft" });
    await addEntry(bob, { local_date: addDays(today, -3), body: "too far back" });

    expect(await getMyStreak(bob)).toEqual({ days: 2, wroteToday: true, today });
  });

  it("creates a private draft dated in the member's timezone, once per clientId", async () => {
    const clientId = randomUUID();
    const first = await createEntry(alice, { clientId, title: null, body: "First words" });
    const retry = await createEntry(alice, { clientId, title: "ignored", body: "ignored" });
    expect(retry.id).toBe(first.id);
    expect(first).toMatchObject({ status: "draft", visibility: "private", localDate: todayIn(TZ), body: "First words" });
  });

  it("autosaves, publishes only with something written, and stays private to its owner", async () => {
    const draft = await createEntry(alice, { clientId: randomUUID(), title: "Empty so far", body: "" });

    await expect(updateEntry(alice, draft.id, { status: "published" })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    } satisfies Partial<AppError>);

    const saved = await updateEntry(alice, draft.id, { body: "Now there is text." });
    expect(saved.body).toBe("Now there is text.");
    const published = await updateEntry(alice, draft.id, { status: "published" });
    expect(published.status).toBe("published");

    // Another member can neither read nor change it.
    await expect(getMyEntry(bob, draft.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(updateEntry(bob, draft.id, { body: "mine" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await getMyEntry(alice, draft.id)).body).toBe("Now there is text.");
  });

  it("pages through entries without repeating or skipping any", async () => {
    const carol = randomUUID();
    await createAuthUser(carol);
    try {
      for (let day = 1; day <= 5; day++) await addEntry(carol, { local_date: `2026-11-0${day}`, title: `Day ${day}` });
      const first = await listMyEntries(carol, 2, 0);
      const second = await listMyEntries(carol, 2, 2);
      const third = await listMyEntries(carol, 2, 4);
      expect([...first, ...second, ...third].map((e) => e.title)).toEqual(["Day 5", "Day 4", "Day 3", "Day 2", "Day 1"]);
    } finally {
      await admin`delete from auth.users where id = ${carol}`;
    }
  });

  it("soft-deletes only the owner's entry, and it vanishes from every read", async () => {
    const entry = await createEntry(alice, { clientId: randomUUID(), title: "To delete", body: "bye" });

    await expect(deleteEntry(bob, entry.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await deleteEntry(alice, entry.id);

    await expect(getMyEntry(alice, entry.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(updateEntry(alice, entry.id, { body: "back?" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(deleteEntry(alice, entry.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await listMyEntries(alice, 50)).map((e) => e.id)).not.toContain(entry.id);

    // The row is kept (soft delete), just hidden.
    const [row] = await admin`select deleted_at from public.entries where id = ${entry.id}`;
    expect(row.deleted_at).toBeInstanceOf(Date);
  });

  it("never lets a published entry be emptied, while a draft can be", async () => {
    const draft = await createEntry(alice, { clientId: randomUUID(), title: "Draft", body: "words" });
    await expect(updateEntry(alice, draft.id, { body: "" })).resolves.toMatchObject({ body: "" });

    const done = await createEntry(alice, { clientId: randomUUID(), title: "Done", body: "words" });
    await updateEntry(alice, done.id, { status: "published" });
    await expect(updateEntry(alice, done.id, { body: "   " })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      message: "A published entry can't be empty.",
    });
    expect((await getMyEntry(alice, done.id)).body).toBe("words");
    await expect(updateEntry(alice, done.id, { body: "new words" })).resolves.toMatchObject({ body: "new words" });
  });
});

