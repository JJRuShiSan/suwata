import { z } from "zod";
import { isValidTimeZone } from "@/lib/calendar";
import { THEMES } from "@/lib/theme";

/** Profile limits. The database enforces the same values (db/migrations/*_create-users.js). */
export const PROFILE_LIMITS = {
  usernameMin: 3,
  usernameMax: 30,
  displayNameMax: 60,
  bioMax: 280,
} as const;

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;

export const usernameSchema = z
  .string()
  .trim()
  .regex(
    USERNAME_PATTERN,
    `Use ${PROFILE_LIMITS.usernameMin}–${PROFILE_LIMITS.usernameMax} letters, numbers or underscores.`,
  );

export const timezoneSchema = z
  .string()
  .trim()
  .refine(isValidTimeZone, "Choose a valid time zone.");

/** Trimmed text where an empty value means "clear it" (stored as null). */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be at most ${max} characters.`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional();

/**
 * PATCH /api/users/me. Only profile fields; avatar and motivation picture paths
 * are set by the upload flow, and id / welcome_sent_at never come from the client.
 */
export const updateMeSchema = z
  .strictObject({
    username: usernameSchema.optional(),
    displayName: optionalText(PROFILE_LIMITS.displayNameMax, "Name"),
    bio: optionalText(PROFILE_LIMITS.bioMax, "Bio"),
    timezone: timezoneSchema.optional(),
    theme: z.enum(THEMES).optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: "Nothing to update.",
  });

/** DELETE /api/users/me: the member types their username to confirm. */
export const deleteAccountSchema = z.strictObject({ confirm: z.string().trim().min(1, "Type your username.") });
export type DeleteAccountInput = z.input<typeof deleteAccountSchema>;

/** What the client sends. */
export type UpdateMeInput = z.input<typeof updateMeSchema>;
/** What the service receives after validation. */
export type UpdateMeData = z.output<typeof updateMeSchema>;
