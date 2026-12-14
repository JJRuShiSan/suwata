import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AppError, notFound } from "@/lib/api/errors";
import type { User } from "@/types/db";
import type { Me } from "@/types/users";
import type { UpdateMeData } from "@/validators/users.validator";

/**
 * The signed-in member's own profile. Every query is scoped to `userId`,
 * which the route handler takes from the verified session.
 */

function toMe(row: User): Me {
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    bio: row.bio,
    avatarPath: row.avatarPath,
    motivationImagePath: row.motivationImagePath,
    theme: row.theme,
    timezone: row.timezone,
    createdAt: row.createdAt.toISOString(),
  };
}

const usernameTaken = () =>
  new AppError("VALIDATION_ERROR", "Please check the highlighted fields.", {
    username: ["That username is taken."],
  });

export async function getMe(userId: string): Promise<Me> {
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  // The row is created by the signup trigger, so this only happens if that failed.
  if (!row) throw notFound("Your profile isn't ready yet. Please sign in again.");
  return toMe(row);
}

/** True if another member already has this username (case-insensitive). */
export async function isUsernameTaken(username: string, exceptUserId?: string): Promise<boolean> {
  const sameName = sql`lower(${users.username}) = lower(${username})`;
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(exceptUserId ? and(sameName, ne(users.id, exceptUserId)) : sameName)
    .limit(1);
  return row !== undefined;
}

export async function updateMe(userId: string, changes: UpdateMeData): Promise<Me> {
  if (changes.username !== undefined && (await isUsernameTaken(changes.username, userId))) {
    throw usernameTaken();
  }

  // Build the SET list from known fields only; undefined means "leave unchanged".
  const set: Partial<Pick<User, "username" | "displayName" | "bio" | "timezone" | "theme">> = {};
  if (changes.username !== undefined) set.username = changes.username;
  if (changes.displayName !== undefined) set.displayName = changes.displayName;
  if (changes.bio !== undefined) set.bio = changes.bio;
  if (changes.timezone !== undefined) set.timezone = changes.timezone;
  if (changes.theme !== undefined) set.theme = changes.theme;

  try {
    const [row] = await db.update(users).set(set).where(eq(users.id, userId)).returning();
    if (!row) throw notFound("Your profile isn't ready yet. Please sign in again.");
    return toMe(row);
  } catch (err) {
    // Two people claiming the same username at once: the unique index decides.
    if (isUniqueViolation(err, "uq_users_username_lower")) throw usernameTaken();
    throw err;
  }
}

function isUniqueViolation(err: unknown, constraint: string): boolean {
  let current: unknown = err;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth++) {
    const e = current as { code?: unknown; constraint_name?: unknown; constraint?: unknown };
    if (e.code === "23505") return e.constraint_name === constraint || e.constraint === constraint;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/** The member's timezone (IANA name), which decides what "today" is for them. */
export async function userTimezone(userId: string): Promise<string> {
  const [user] = await db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw notFound("Your profile isn't ready yet. Please sign in again.");
  return user.timezone;
}
