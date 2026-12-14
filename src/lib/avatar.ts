/** Profile photos: what is accepted, and where each member's file goes. */
export const AVATAR_LIMITS = {
  maxBytes: 2 * 1024 * 1024,
  types: ["image/jpeg", "image/png", "image/webp"] as const,
} as const;

export type AvatarType = (typeof AVATAR_LIMITS.types)[number];

const EXTENSIONS: Record<AvatarType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * The image type from the file's first bytes, never from its name or the browser's
 * claim. Null for anything that isn't a JPEG, PNG or WebP.
 */
export function sniffImageType(bytes: Uint8Array): AvatarType | null {
  const at = (i: number, ...values: number[]) => values.every((v, k) => bytes[i + k] === v);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/** A new photo's path in the avatars bucket: inside the member's own folder, never reused. */
export function avatarPath(userId: string, type: AvatarType, now: number = Date.now()): string {
  return `${userId}/avatar-${now}.${EXTENSIONS[type]}`;
}

/** The address the app shows a member's photo at. The path in it changes with each new photo. */
export function avatarUrl(path: string): string {
  return `/api/users/me/avatar?v=${encodeURIComponent(path)}`;
}
