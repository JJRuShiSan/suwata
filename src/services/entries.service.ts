import "server-only";
import { and, desc, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { entries, users } from "@/db/schema";
import { addDays, todayIn } from "@/lib/calendar";
import { notFound } from "@/lib/api/errors";
import { excerpt } from "@/lib/excerpt";
import { currentStreak, wroteToday } from "@/lib/streak";
import type { EntrySummary, Streak } from "@/types/entries";

/**
 * The signed-in member's own entries. Every query is scoped to `userId`, which the
 * route handler takes from the verified session, and skips soft-deleted rows.
 */

/** The newest entries first (by day, then by when they were written). Drafts included. */
export async function listMyEntries(userId: string, limit: number): Promise<EntrySummary[]> {
  const rows = await db
    .select({
      id: entries.id,
      title: entries.title,
      body: entries.body,
      localDate: entries.localDate,
      status: entries.status,
      visibility: entries.visibility,
      updatedAt: entries.updatedAt,
    })
    .from(entries)
    .where(and(eq(entries.userId, userId), isNull(entries.deletedAt)))
    .orderBy(desc(entries.localDate), desc(entries.createdAt))
    .limit(limit);

  return rows.map(({ body, updatedAt, ...row }) => ({
    ...row,
    excerpt: excerpt(body),
    updatedAt: updatedAt.toISOString(),
  }));
}

/** Longest a streak is counted back. Keeps the query small. */
const STREAK_LOOKBACK_DAYS = 400;

/** Writing streak in the member's own timezone. Only published entries count. */
export async function getMyStreak(userId: string): Promise<Streak> {
  const [user] = await db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw notFound("Your profile isn't ready yet. Please sign in again.");

  const today = todayIn(user.timezone);
  const rows = await db
    .selectDistinct({ localDate: entries.localDate })
    .from(entries)
    .where(
      and(
        eq(entries.userId, userId),
        eq(entries.status, "published"),
        isNull(entries.deletedAt),
        lte(entries.localDate, today),
        gte(entries.localDate, addDays(today, -STREAK_LOOKBACK_DAYS)),
      ),
    );

  const days = rows.map((r) => r.localDate);
  return { days: currentStreak(days, today), wroteToday: wroteToday(days, today), today };
}
