import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { entries, moodColors, moods, tasks, users } from "@/db/schema";
import { todayIn } from "@/lib/calendar";
import { AppError, notFound } from "@/lib/api/errors";
import { entriesToMarkdown } from "@/lib/export";
import { removeAllAvatarFiles } from "./avatars.service";

/**
 * The member's whole account: exporting everything, and deleting it. Every query is
 * scoped to `userId`, which the route handler takes from the verified session.
 */

/** Everything the member has written or set, as plain data (README → "Your words are yours"). */
export async function exportAccount(userId: string) {
  const [me] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!me) throw notFound("We couldn't find your account.");

  const [myEntries, myMoodColors, myMoods, myTasks] = await Promise.all([
    db.select().from(entries).where(eq(entries.userId, userId)).orderBy(asc(entries.localDate), asc(entries.createdAt)),
    db.select().from(moodColors).where(eq(moodColors.userId, userId)).orderBy(asc(moodColors.position)),
    db.select().from(moods).where(eq(moods.userId, userId)).orderBy(asc(moods.localDate)),
    db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(asc(tasks.position), asc(tasks.createdAt)),
  ]);
  const colorName = new Map(myMoodColors.map((c) => [c.id, c.label]));

  return {
    exportedAt: new Date().toISOString(),
    profile: {
      username: me.username,
      displayName: me.displayName,
      bio: me.bio,
      timezone: me.timezone,
      theme: me.theme,
      joinedAt: me.createdAt.toISOString(),
    },
    // Deleted entries are kept for the author's own export (README → soft deletes).
    entries: myEntries.map((e) => ({
      title: e.title,
      body: e.body,
      tags: e.tags,
      date: e.localDate,
      status: e.status,
      visibility: e.visibility,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
      deletedAt: e.deletedAt?.toISOString() ?? null,
    })),
    moodColors: myMoodColors.map((c) => ({ label: c.label, color: c.color })),
    moods: myMoods.map((m) => ({
      date: m.localDate,
      mood: m.moodColorId ? (colorName.get(m.moodColorId) ?? null) : null,
      note: m.note,
    })),
    tasks: myTasks
      .filter((t) => t.parentId === null)
      .map((t) => ({
        title: t.title,
        description: t.description,
        dueDate: t.dueLocalDate,
        doneAt: t.completedAt?.toISOString() ?? null,
        deletedAt: t.deletedAt?.toISOString() ?? null,
        subtasks: myTasks
          .filter((s) => s.parentId === t.id)
          .map((s) => ({
            title: s.title,
            doneAt: s.completedAt?.toISOString() ?? null,
            deletedAt: s.deletedAt?.toISOString() ?? null,
          })),
      })),
  };
}

/** The member's journal (entries not deleted) as one Markdown file. */
export async function exportEntriesMarkdown(userId: string): Promise<string> {
  const data = await exportAccount(userId);
  const who = data.profile.displayName ?? data.profile.username ?? null;
  const live = data.entries.filter((e) => e.deletedAt === null).map((e) => ({ ...e, localDate: e.date }));
  return entriesToMarkdown(live, who, todayIn(data.profile.timezone));
}

/**
 * Delete the account and everything in it, at once. The member confirms by typing their
 * username (any case). Removing the auth user cascades to public.users and every table
 * that belongs to them. Photos are removed from storage first (avatars.service).
 */
export async function checkDeleteConfirmation(userId: string, confirm: string): Promise<void> {
  const [me] = await db.select({ username: users.username }).from(users).where(eq(users.id, userId)).limit(1);
  if (!me) throw notFound("We couldn't find your account.");
  if (!me.username || me.username.toLowerCase() !== confirm.trim().toLowerCase()) {
    throw new AppError("VALIDATION_ERROR", "That isn't your username.", { confirm: ["That isn't your username."] });
  }
}

export async function deleteAccount(
  userId: string,
  confirm: string,
  removeFiles: (userId: string) => Promise<void> = removeAllAvatarFiles,
): Promise<void> {
  await checkDeleteConfirmation(userId, confirm);
  // Files first: if storage fails, this throws and the account stays, photos and all.
  await removeFiles(userId);
  await db.execute(sql`delete from auth.users where id = ${userId}`);
}
