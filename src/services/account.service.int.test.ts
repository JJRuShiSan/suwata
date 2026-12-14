import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkDeleteConfirmation, deleteAccount, exportAccount, exportEntriesMarkdown } from "./account.service";
import { createEntry, deleteEntry, updateEntry } from "./entries.service";
import { createTask } from "./tasks.service";
import { getMe, updateMe } from "./users.service";

/**
 * Integration test against the real database (npm run test:int).
 * Creates throwaway auth users; deleteAccount removes one, afterAll removes the rest.
 */

const admin = postgres(process.env.DIRECT_URL!, { max: 1, onnotice: () => {} });
const iris = randomUUID();
const jo = randomUUID();
const TZ = "Asia/Manila";

async function createAuthUser(id: string) {
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.invalid`}, ${admin.json({ timezone: TZ })}, now(), now())`;
}

beforeAll(async () => {
  await createAuthUser(iris);
  await createAuthUser(jo);
  await updateMe(iris, { username: `iris_${iris.slice(0, 8)}`, displayName: "Iris" });
});

afterAll(async () => {
  await admin`delete from auth.users where id in (${iris}, ${jo})`;
  await admin.end();
});

describe("account (database)", () => {
  it("saves the theme on the account, and starts everyone on Match my device", async () => {
    expect((await getMe(iris)).theme).toBe("system");
    await expect(updateMe(iris, { theme: "dark" })).resolves.toMatchObject({ theme: "dark" });
  });

  it("only lets a photo path point inside the member's own folder", async () => {
    await expect(
      admin`update public.users set avatar_path = ${`${iris}/avatar-1.png`} where id = ${iris}`,
    ).resolves.toBeDefined();
    await expect(
      admin`update public.users set avatar_path = ${`${jo}/avatar-1.png`} where id = ${iris}`,
    ).rejects.toMatchObject({
      code: "23514",
    });
    await expect(
      admin`update public.users set avatar_path = ${`${iris}/../x.png`} where id = ${iris}`,
    ).rejects.toMatchObject({
      code: "23514",
    });
    await admin`update public.users set avatar_path = null where id = ${iris}`;
  });

  it("exports the member's own data only, deleted entries marked, and the journal as Markdown", async () => {
    const kept = await createEntry(iris, { clientId: randomUUID(), title: "Kept", body: "Still here." });
    await updateEntry(iris, kept.id, { status: "published" });
    const gone = await createEntry(iris, { clientId: randomUUID(), title: "Gone", body: "Deleted later." });
    await deleteEntry(iris, gone.id);
    await createTask(iris, { clientId: randomUUID(), title: "Water the plants" });
    await createEntry(jo, { clientId: randomUUID(), title: "Not Iris's", body: "Jo's page." });

    const data = await exportAccount(iris);
    expect(data.profile).toMatchObject({ displayName: "Iris", timezone: TZ });
    expect(data.entries.map((e) => [e.title, e.deletedAt === null])).toEqual([
      ["Kept", true],
      ["Gone", false],
    ]);
    expect(data.tasks.map((t) => t.title)).toEqual(["Water the plants"]);
    expect(data.moodColors).toHaveLength(6);

    const md = await exportEntriesMarkdown(iris);
    expect(md).toContain("## Kept");
    expect(md).not.toContain("Gone");
    expect(md).not.toContain("Jo's page");
  });

  it("deletes the account and everything in it, once the username is typed", async () => {
    const [me] = await admin`select username from public.users where id = ${iris}`;
    await expect(checkDeleteConfirmation(iris, "someone_else")).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(checkDeleteConfirmation(iris, me.username.toUpperCase())).resolves.toBeUndefined();

    // Storage needs a browser session; the file step is checked in unit tests.
    await expect(deleteAccount(iris, "someone_else", async () => {})).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await deleteAccount(iris, me.username, async () => {});
    const [left] = await admin`
      select (select count(*) from auth.users where id = ${iris})::int as auth,
             (select count(*) from public.users where id = ${iris})::int as profile,
             (select count(*) from public.entries where user_id = ${iris})::int as entries,
             (select count(*) from public.tasks where user_id = ${iris})::int as tasks,
             (select count(*) from public.mood_colors where user_id = ${iris})::int as "moodColors",
             (select count(*) from public.moods where user_id = ${iris})::int as moods`;
    expect(left).toEqual({ auth: 0, profile: 0, entries: 0, tasks: 0, moodColors: 0, moods: 0 });
    expect((await exportAccount(jo)).entries).toHaveLength(1);
  });
});
