import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getCalendarMonth } from "./calendar.service";
import { listMyEntries } from "./entries.service";

/**
 * Integration test against the real database (npm run test:int).
 * Creates two throwaway auth users and deletes them afterwards (entries go with the cascade).
 */

const admin = postgres(process.env.DIRECT_URL!, { max: 1, onnotice: () => {} });
const carol = randomUUID();
const dan = randomUUID();

async function createAuthUser(id: string) {
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.invalid`}, ${admin.json({ timezone: "Asia/Manila" })}, now(), now())`;
}

async function addEntry(userId: string, fields: Record<string, unknown>) {
  await admin`insert into public.entries ${admin({ user_id: userId, client_id: randomUUID(), status: "published", ...fields })}`;
}

beforeAll(async () => {
  await createAuthUser(carol);
  await createAuthUser(dan);
  await addEntry(carol, { local_date: "2026-11-30", title: "Last of November" });
  await addEntry(carol, { local_date: "2026-12-01", title: "First" });
  await addEntry(carol, { local_date: "2026-12-13", title: "Morning" });
  await addEntry(carol, { local_date: "2026-12-13", title: "Evening", status: "draft" });
  await addEntry(carol, { local_date: "2026-12-20", title: "Deleted", deleted_at: new Date() });
  await addEntry(carol, { local_date: "2027-01-01", title: "New year" });
  await addEntry(dan, { local_date: "2026-12-13", title: "Not Carol's" });
});

afterAll(async () => {
  await admin`delete from auth.users where id in (${carol}, ${dan})`;
  await admin.end();
});

describe("calendar.service (database)", () => {
  it("counts my live entries per day, drafts included, within the month only", async () => {
    expect(await getCalendarMonth(carol, "2026-12")).toEqual({
      month: "2026-12",
      days: [
        { date: "2026-12-01", entries: 1 },
        { date: "2026-12-13", entries: 2 },
      ],
    });
  });

  it("is empty for a month with nothing in it", async () => {
    expect(await getCalendarMonth(carol, "2026-06")).toEqual({ month: "2026-06", days: [] });
  });

  it("lists one day's entries, mine only", async () => {
    const day = await listMyEntries(carol, 50, 0, "2026-12-13");
    expect(day.map((e) => e.title).sort()).toEqual(["Evening", "Morning"]);
    expect(await listMyEntries(dan, 50, 0, "2026-12-01")).toEqual([]);
  });
});
