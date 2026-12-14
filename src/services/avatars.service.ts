import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { AppError, notFound } from "@/lib/api/errors";
import { AVATAR_LIMITS, avatarPath, sniffImageType } from "@/lib/avatar";
import { createClient } from "@/lib/supabase/server";
import { getMe } from "./users.service";
import type { Me } from "@/types/users";

/**
 * Profile photos in the private `avatars` bucket. Storage calls use the member's own
 * session, so storage RLS (own folder only) applies on top of these checks.
 */
const BUCKET = "avatars";

/** Store a new photo and point the profile at it. Any older photo is removed afterwards. */
export async function setAvatar(userId: string, file: File): Promise<Me> {
  if (file.size === 0) throw new AppError("VALIDATION_ERROR", "That file is empty.");
  if (file.size > AVATAR_LIMITS.maxBytes) {
    throw new AppError("PAYLOAD_TOO_LARGE", "Choose a photo under 2 MB.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) throw new AppError("VALIDATION_ERROR", "Choose a JPEG, PNG or WebP photo.");

  const storage = (await createClient()).storage.from(BUCKET);
  const path = avatarPath(userId, type);
  const { error } = await storage.upload(path, bytes, { contentType: type, upsert: false });
  if (error) throw new AppError("INTERNAL_ERROR", "We couldn't save your photo. Try again.");

  try {
    await db.update(users).set({ avatarPath: path }).where(eq(users.id, userId));
  } catch (err) {
    await storage.remove([path]);
    throw err;
  }
  // Sweep the folder rather than remove just the previous photo, so an earlier failed
  // remove leaves nothing behind. Best effort: the photo is saved.
  await removeFolder(userId).catch(() => undefined);
  return getMe(userId);
}

/** Take the photo off the profile and out of storage. */
export async function removeAvatar(userId: string): Promise<Me> {
  const [before] = await db.select({ path: users.avatarPath }).from(users).where(eq(users.id, userId)).limit(1);
  if (!before) throw notFound("We couldn't find your account.");
  if (before.path) {
    await db
      .update(users)
      .set({ avatarPath: null })
      .where(and(eq(users.id, userId), eq(users.avatarPath, before.path)));
    await removeFolder(userId).catch(() => undefined);
  }
  return getMe(userId);
}

/** The member's current photo and its path, or null when there is none. */
export async function readAvatar(userId: string): Promise<{ path: string; photo: Blob } | null> {
  const [me] = await db.select({ path: users.avatarPath }).from(users).where(eq(users.id, userId)).limit(1);
  if (!me?.path) return null;
  const { data, error } = await (await createClient()).storage.from(BUCKET).download(me.path);
  return error || !data ? null : { path: me.path, photo: data };
}

/**
 * Every photo of the member's, removed (before the account is deleted). The profile stops
 * pointing at a photo first, so a later failure never leaves a broken one. Throws if
 * storage fails, so the account is never deleted with photos left behind.
 */
export async function removeAllAvatarFiles(userId: string): Promise<void> {
  await db.update(users).set({ avatarPath: null }).where(eq(users.id, userId));
  await removeFolder(userId);
}

/**
 * Remove the files in the member's folder, except the photo the profile points at right
 * now (read again each round, so a photo saved at the same moment by another tab is kept).
 */
async function removeFolder(userId: string): Promise<void> {
  const storage = (await createClient()).storage.from(BUCKET);
  const failed = () => new AppError("INTERNAL_ERROR", "We couldn't delete your photo. Try again.");
  // list() returns at most 100 at a time; keep going until only the current photo is left.
  for (let round = 0; round < 50; round++) {
    const { data, error } = await storage.list(userId, { limit: 100 });
    if (error) throw failed();
    const [me] = await db.select({ path: users.avatarPath }).from(users).where(eq(users.id, userId)).limit(1);
    const paths = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== me?.path);
    if (paths.length === 0) return;
    const removed = await storage.remove(paths);
    if (removed.error) throw failed();
  }
  throw failed();
}
