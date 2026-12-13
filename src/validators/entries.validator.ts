import { z } from "zod";
import { isLocalDate } from "@/lib/calendar";

export const ENTRY_LIST_LIMITS = { default: 20, max: 50 } as const;

/** Entry limits. The database enforces the same values (db/migrations/*_create-entries.js). */
export const ENTRY_LIMITS = {
  titleMax: 150,
  bodyMax: 50_000,
} as const;

/**
 * GET /api/entries query string. `offset` pages through the list (Journals "Show more");
 * `date` (YYYY-MM-DD) keeps only that day's entries (Calendar).
 */
export const listEntriesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(ENTRY_LIST_LIMITS.max).default(ENTRY_LIST_LIMITS.default),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
  date: z.string().refine(isLocalDate, "Use a date like 2026-12-13.").optional(),
});

export type ListEntriesQuery = z.output<typeof listEntriesQuerySchema>;

/** A title: trimmed, and an empty one means "no title" (stored as null). */
const titleSchema = z
  .string()
  .trim()
  .max(ENTRY_LIMITS.titleMax, `Keep the title under ${ENTRY_LIMITS.titleMax} characters.`)
  .transform((v) => (v === "" ? null : v))
  .nullable();

const bodySchema = z
  .string()
  .max(ENTRY_LIMITS.bodyMax, `This entry is too long. Keep it under ${ENTRY_LIMITS.bodyMax.toLocaleString("en-US")} characters.`);

/**
 * POST /api/entries. Creates a private draft. `clientId` is generated in the browser
 * once per new entry, so a retried request returns the same entry instead of a copy.
 */
export const createEntrySchema = z.strictObject({
  clientId: z.uuid("clientId must be a UUID."),
  title: titleSchema.optional(),
  body: bodySchema.default(""),
});

/**
 * PATCH /api/entries/[id]. Autosave sends title/body; Submit sends status "published".
 * Visibility is not editable yet: sharing comes with the Community work.
 */
export const updateEntrySchema = z
  .strictObject({
    title: titleSchema.optional(),
    body: bodySchema.optional(),
    status: z.literal("published").optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: "Nothing to update." });

export type CreateEntryInput = z.input<typeof createEntrySchema>;
export type CreateEntryData = z.output<typeof createEntrySchema>;
export type UpdateEntryInput = z.input<typeof updateEntrySchema>;
export type UpdateEntryData = z.output<typeof updateEntrySchema>;
