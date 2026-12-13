import "server-only";
import { and, desc, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { entries, users } from "@/db/schema";
import { addDays, todayIn, type LocalDate } from "@/lib/calendar";
import { AppError, notFound } from "@/lib/api/errors";
import { excerpt } from "@/lib/excerpt";
import { currentStreak, wroteToday } from "@/lib/streak";
import type { Entry } from "@/types/db";
import type { EntryDetail, EntrySummary, Streak } from "@/types/entries";
import type { CreateEntryData, UpdateEntryData } from "@/validators/entries.validator";

/**
 * The signed-in member's own entries. Every query is scoped to `userId`, which the
 * route handler takes from the verified session, and skips soft-deleted rows.
 */

/**
 * The newest entries first (by day, then by when they were written). Drafts included.
 * With `date`, only that day's entries.
 */
export async function listMyEntries(
  userId: string,
  limit: number,
  offset = 0,
  date?: LocalDate,
): Promise<EntrySummary[]> {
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
    .where(
      and(
        eq(entries.userId, userId),
        isNull(entries.deletedAt),
        date === undefined ? undefined : eq(entries.localDate, date),
      ),
    )
    .orderBy(desc(entries.localDate), desc(entries.createdAt), desc(entries.id))
    .limit(limit)
    .offset(offset);

  return rows.map(({ body, updatedAt, ...row }) => ({
    ...row,
    excerpt: excerpt(body),
    updatedAt: updatedAt.toISOString(),
  }));
}

function toDetail(row: Entry): EntryDetail {
  return {
    id: row.id,
    clientId: row.clientId,
    title: row.title,
    body: row.body,
    status: row.status,
    visibility: row.visibility,
    localDate: row.localDate,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const entryNotFound = () => notFound("We couldn't find that entry.");

async function userTimezone(userId: string): Promise<string> {
  const [user] = await db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw notFound("Your profile isn't ready yet. Please sign in again.");
  return user.timezone;
}

/**
 * Starts a private draft dated today in the member's timezone. Idempotent: the same
 * clientId returns the entry already created instead of making a second one.
 */
export async function createEntry(userId: string, input: CreateEntryData): Promise<EntryDetail> {
  const localDate = todayIn(await userTimezone(userId));
  const [created] = await db
    .insert(entries)
    .values({ userId, clientId: input.clientId, title: input.title ?? null, body: input.body, localDate })
    .onConflictDoNothing({ target: [entries.userId, entries.clientId] })
    .returning();
  if (created) return toDetail(created);

  const [existing] = await db
    .select()
    .from(entries)
    .where(and(eq(entries.userId, userId), eq(entries.clientId, input.clientId)))
    .limit(1);
  if (!existing || existing.deletedAt) throw entryNotFound();
  return toDetail(existing);
}

/** One of the member's own live entries. */
export async function getMyEntry(userId: string, entryId: string): Promise<EntryDetail> {
  const [row] = await db
    .select()
    .from(entries)
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId), isNull(entries.deletedAt)))
    .limit(1);
  if (!row) throw entryNotFound();
  return toDetail(row);
}

/**
 * Autosave (title/body) and Submit (status "published"). A published entry always
 * has something written in it: it can't be published empty, or emptied afterwards.
 */
export async function updateEntry(userId: string, entryId: string, changes: UpdateEntryData): Promise<EntryDetail> {
  const own = and(eq(entries.id, entryId), eq(entries.userId, userId), isNull(entries.deletedAt));

  const publishing = changes.status === "published";
  if (publishing || changes.body?.trim() === "") {
    const current = await getMyEntry(userId, entryId);
    const body = changes.body ?? current.body;
    if (body.trim() === "" && (publishing || current.status === "published")) {
      const message = publishing ? "Write something before you submit." : "A published entry can't be empty.";
      throw new AppError("VALIDATION_ERROR", message, { body: [message] });
    }
  }

  const set: Partial<Pick<Entry, "title" | "body" | "status">> = {};
  if (changes.title !== undefined) set.title = changes.title;
  if (changes.body !== undefined) set.body = changes.body;
  if (changes.status !== undefined) set.status = changes.status;

  const [row] = await db.update(entries).set(set).where(own).returning();
  if (!row) throw entryNotFound();
  return toDetail(row);
}

/** Soft delete: the entry disappears from every list, but the row is kept. */
export async function deleteEntry(userId: string, entryId: string): Promise<void> {
  const [row] = await db
    .update(entries)
    .set({ deletedAt: new Date() })
    .where(and(eq(entries.id, entryId), eq(entries.userId, userId), isNull(entries.deletedAt)))
    .returning({ id: entries.id });
  if (!row) throw entryNotFound();
}

/** Longest a streak is counted back. Keeps the query small. */
const STREAK_LOOKBACK_DAYS = 400;

/** Writing streak in the member's own timezone. Only published entries count. */
export async function getMyStreak(userId: string): Promise<Streak> {
  const today = todayIn(await userTimezone(userId));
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
