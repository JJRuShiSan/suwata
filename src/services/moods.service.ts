import "server-only";
import { and, asc, count, eq, gte, isNull, lte, max } from "drizzle-orm";
import { db } from "@/db";
import { moodColors, moods } from "@/db/schema";
import { AppError, notFound } from "@/lib/api/errors";
import { compareLocalDates, monthBounds, todayIn, type LocalDate, type Month } from "@/lib/calendar";
import { MOOD_LIMITS } from "@/lib/mood";
import type { MoodColor, MoodDay, MoodMonth } from "@/types/moods";
import type { CreateMoodColorData, SetMoodDayData, UpdateMoodColorData } from "@/validators/moods.validator";
import { userTimezone } from "./users.service";

/**
 * The member's mood board: their own moods (name + colour) and the mood and note they
 * keep for each day. Every query is scoped to `userId`, taken from the verified session.
 */

const colorNotFound = () => notFound("We couldn't find that mood.");

/** The day's mood colour was removed while the day was being saved. */
function isMoodColorGone(err: unknown): boolean {
  let current: unknown = err;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth++) {
    const e = current as {
      code?: unknown;
      constraint_name?: unknown;
      constraint?: unknown;
    };
    if (e.code === "23503")
      return e.constraint_name === "fk_moods_mood_color" || e.constraint === "fk_moods_mood_color";
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

const colorFields = {
  id: moodColors.id,
  label: moodColors.label,
  color: moodColors.color,
  position: moodColors.position,
};

/** The member's moods, in their order. */
export async function listMoodColors(userId: string): Promise<MoodColor[]> {
  return db
    .select(colorFields)
    .from(moodColors)
    .where(eq(moodColors.userId, userId))
    .orderBy(asc(moodColors.position), asc(moodColors.createdAt));
}

/** Add a mood at the end of the list. A member keeps at most MOOD_LIMITS.maxColors. */
export async function createMoodColor(userId: string, data: CreateMoodColorData): Promise<MoodColor> {
  const [{ total, last }] = await db
    .select({ total: count(), last: max(moodColors.position) })
    .from(moodColors)
    .where(eq(moodColors.userId, userId));
  if (total >= MOOD_LIMITS.maxColors) {
    throw new AppError("VALIDATION_ERROR", `You can keep up to ${MOOD_LIMITS.maxColors} moods.`);
  }
  const [row] = await db
    .insert(moodColors)
    .values({
      userId,
      label: data.label,
      color: data.color,
      position: (last ?? -1) + 1,
    })
    .returning(colorFields);
  return row;
}

export async function updateMoodColor(userId: string, id: string, changes: UpdateMoodColorData): Promise<MoodColor> {
  const [row] = await db
    .update(moodColors)
    .set(changes)
    .where(and(eq(moodColors.id, id), eq(moodColors.userId, userId)))
    .returning(colorFields);
  if (!row) throw colorNotFound();
  return row;
}

/** Remove a mood. Days that had it lose their colour but keep their note. */
export async function deleteMoodColor(userId: string, id: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx
      .delete(moodColors)
      .where(and(eq(moodColors.id, id), eq(moodColors.userId, userId)))
      .returning({ id: moodColors.id });
    if (!row) throw colorNotFound();
    // The foreign key cleared mood_color_id; a day left with nothing on it goes.
    await tx.delete(moods).where(and(eq(moods.userId, userId), isNull(moods.moodColorId), isNull(moods.note)));
  });
}

/** The days of a month that have a mood or a note. */
export async function getMoodMonth(userId: string, month: Month): Promise<MoodMonth> {
  const { start, end } = monthBounds(`${month}-01`);
  const days = await db
    .select({
      date: moods.localDate,
      moodColorId: moods.moodColorId,
      note: moods.note,
    })
    .from(moods)
    .where(and(eq(moods.userId, userId), gte(moods.localDate, start), lte(moods.localDate, end)))
    .orderBy(asc(moods.localDate));
  return { month, days };
}

/**
 * Set a day's mood and/or note (one row per day; setting again updates it). A field
 * left out keeps its value; null clears it. A day with neither is removed. Days still
 * ahead can't be set.
 */
export async function setMoodDay(userId: string, date: LocalDate, data: SetMoodDayData): Promise<MoodDay> {
  const today = todayIn(await userTimezone(userId));
  if (compareLocalDates(date, today) > 0) {
    throw new AppError("VALIDATION_ERROR", "This day is still ahead. You can mark it once it comes.");
  }

  return db
    .transaction(async (tx) => {
      if (data.moodColorId) {
        const [own] = await tx
          .select({ id: moodColors.id })
          .from(moodColors)
          .where(and(eq(moodColors.id, data.moodColorId), eq(moodColors.userId, userId)));
        if (!own) throw colorNotFound();
      }

      const changes: Partial<{
        moodColorId: string | null;
        note: string | null;
      }> = {};
      if (data.moodColorId !== undefined) changes.moodColorId = data.moodColorId;
      if (data.note !== undefined) changes.note = data.note;

      const [row] = await tx
        .insert(moods)
        .values({
          userId,
          localDate: date,
          moodColorId: null,
          note: null,
          ...changes,
        })
        .onConflictDoUpdate({
          target: [moods.userId, moods.localDate],
          set: changes,
        })
        .returning({
          date: moods.localDate,
          moodColorId: moods.moodColorId,
          note: moods.note,
        });

      if (row.moodColorId === null && row.note === null) {
        await tx.delete(moods).where(and(eq(moods.userId, userId), eq(moods.localDate, date)));
      }
      return row;
    })
    .catch((err: unknown) => {
      if (isMoodColorGone(err)) throw colorNotFound();
      throw err;
    });
}
