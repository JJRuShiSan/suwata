import "server-only";
import { and, asc, count, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { entries } from "@/db/schema";
import { monthBounds, type Month } from "@/lib/calendar";
import type { CalendarMonth } from "@/types/calendar";

/**
 * The calendar is derived, never stored (README): a day's content is whatever carries
 * its date. Scoped to `userId`, which the route takes from the verified session.
 */
export async function getCalendarMonth(userId: string, month: Month): Promise<CalendarMonth> {
  const { start, end } = monthBounds(`${month}-01`);
  const rows = await db
    .select({ date: entries.localDate, entries: count() })
    .from(entries)
    .where(
      and(
        eq(entries.userId, userId),
        isNull(entries.deletedAt),
        gte(entries.localDate, start),
        lte(entries.localDate, end),
      ),
    )
    .groupBy(entries.localDate)
    .orderBy(asc(entries.localDate));

  return { month, days: rows };
}
