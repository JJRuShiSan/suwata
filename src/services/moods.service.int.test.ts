import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, todayIn } from "@/lib/calendar";
import { DEFAULT_MOOD_COLORS, MOOD_LIMITS } from "@/lib/mood";
import {
  createMoodColor,
  deleteMoodColor,
  getMoodMonth,
  listMoodColors,
  setMoodDay,
  updateMoodColor,
} from "./moods.service";

/**
 * Integration test against the real database (npm run test:int).
 * Creates two throwaway auth users and deletes them afterwards (their moods go with the cascade).
 */

const admin = postgres(process.env.DIRECT_URL!, { max: 1, onnotice: () => {} });
const erin = randomUUID();
const finn = randomUUID();
const TZ = "Asia/Manila";

async function createAuthUser(id: string) {
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.invalid`}, ${admin.json({ timezone: TZ })}, now(), now())`;
}

beforeAll(async () => {
  await createAuthUser(erin);
  await createAuthUser(finn);
});

afterAll(async () => {
  await admin`delete from auth.users where id in (${erin}, ${finn})`;
  await admin.end();
});

describe("moods.service (database)", () => {
  it("starts every member with the six default moods, in order", async () => {
    const colors = await listMoodColors(erin);
    expect(colors.map(({ label, color }) => ({ label, color }))).toEqual(DEFAULT_MOOD_COLORS);
  });

  it("adds, renames, recolours and removes a member's own moods only", async () => {
    const hopeful = await createMoodColor(erin, { label: "Hopeful", color: "#7F9ED6" });
    expect(hopeful.position).toBe(6);

    await expect(updateMoodColor(erin, hopeful.id, { label: "Hopeful!", color: "#ABCDEF" })).resolves.toMatchObject({
      label: "Hopeful!",
      color: "#ABCDEF",
    });
    await expect(updateMoodColor(finn, hopeful.id, { label: "Mine now" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(deleteMoodColor(finn, hopeful.id)).rejects.toMatchObject({ code: "NOT_FOUND" });

    await deleteMoodColor(erin, hopeful.id);
    expect((await listMoodColors(erin)).map((c) => c.id)).not.toContain(hopeful.id);
  });

  it(`keeps at most ${MOOD_LIMITS.maxColors} moods`, async () => {
    const start = (await listMoodColors(finn)).length;
    for (let i = start; i < MOOD_LIMITS.maxColors; i++) await createMoodColor(finn, { label: `Mood ${i}`, color: "#B8AF9C" });
    await expect(createMoodColor(finn, { label: "One more", color: "#B8AF9C" })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("sets a day's mood and note, updates either alone, and removes an emptied day", async () => {
    const today = todayIn(TZ);
    const colors = await listMoodColors(erin);
    const calm = colors.find((c) => c.label === "Calm")!;
    const sad = colors.find((c) => c.label === "Sad")!;

    await setMoodDay(erin, today, { moodColorId: calm.id, note: "slow morning" });
    await setMoodDay(erin, today, { moodColorId: sad.id });
    expect((await getMoodMonth(erin, today.slice(0, 7))).days).toContainEqual({
      date: today,
      moodColorId: sad.id,
      note: "slow morning",
    });

    await setMoodDay(erin, today, { moodColorId: null, note: null });
    expect((await getMoodMonth(erin, today.slice(0, 7))).days.map((d) => d.date)).not.toContain(today);
  });

  it("refuses days still ahead and other members' moods", async () => {
    const today = todayIn(TZ);
    const [joyful] = await listMoodColors(erin);
    await expect(setMoodDay(erin, addDays(today, 1), { note: "soon" })).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(setMoodDay(finn, today, { moodColorId: joyful.id })).rejects.toMatchObject({ code: "NOT_FOUND" });
    // The database refuses it too, whatever the app does.
    await expect(
      admin`insert into public.moods (user_id, local_date, mood_color_id) values (${finn}, ${today}, ${joyful.id})`,
    ).rejects.toThrow();
  });

  it("clears a removed mood from its days but keeps their notes", async () => {
    const day1 = addDays(todayIn(TZ), -2);
    const day2 = addDays(todayIn(TZ), -3);
    const tired = await createMoodColor(erin, { label: "Tired", color: "#B8AF9C" });
    await setMoodDay(erin, day1, { moodColorId: tired.id, note: "long day" });
    await setMoodDay(erin, day2, { moodColorId: tired.id });

    await deleteMoodColor(erin, tired.id);

    const [kept] = await admin`select mood_color_id, note from public.moods where user_id = ${erin} and local_date = ${day1}`;
    expect(kept).toEqual({ mood_color_id: null, note: "long day" });
    const gone = await admin`select 1 from public.moods where user_id = ${erin} and local_date = ${day2}`;
    expect(gone).toHaveLength(0);
  });
});
