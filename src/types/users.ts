import type { Theme } from "@/lib/theme";

/** The signed-in member's own profile, as returned by GET /api/users/me. */
export type Me = {
  id: string;
  /** Null until chosen; the app asks for one before Home. */
  username: string | null;
  displayName: string | null;
  bio: string | null;
  avatarPath: string | null;
  motivationImagePath: string | null;
  /** IANA name, e.g. "Asia/Manila". Every local date is computed from it. */
  timezone: string;
  /** Light, Dark, or "system" (match the device). */
  theme: Theme;
  /** ISO 8601. */
  createdAt: string;
};
