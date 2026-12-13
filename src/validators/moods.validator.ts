import { z } from "zod";
import { isMonth } from "@/lib/calendar";
import { MOOD_LIMITS, isHexColor, normalizeHexColor } from "@/lib/mood";

const labelSchema = z
  .string()
  .trim()
  .min(1, "Give this mood a name.")
  .max(MOOD_LIMITS.labelMax, `Keep the name under ${MOOD_LIMITS.labelMax} characters.`);

const colorSchema = z.string().refine(isHexColor, "Pick a colour.").transform(normalizeHexColor);

/** POST /api/mood-colors */
export const createMoodColorSchema = z.strictObject({ label: labelSchema, color: colorSchema });
export type CreateMoodColorInput = z.input<typeof createMoodColorSchema>;
export type CreateMoodColorData = z.output<typeof createMoodColorSchema>;

/** PATCH /api/mood-colors/[id] */
export const updateMoodColorSchema = z
  .strictObject({ label: labelSchema.optional(), color: colorSchema.optional() })
  .refine((v) => v.label !== undefined || v.color !== undefined, "Nothing to change.");
export type UpdateMoodColorInput = z.input<typeof updateMoodColorSchema>;
export type UpdateMoodColorData = z.output<typeof updateMoodColorSchema>;

/** GET /api/moods?month=YYYY-MM */
export const moodMonthQuerySchema = z.object({
  month: z.string().refine(isMonth, "Use a month like 2026-12."),
});

/**
 * PUT /api/moods/[date]: set a day's mood and/or note. `null` clears it; a missing
 * field is left as it is. An empty note counts as no note.
 */
export const setMoodDaySchema = z
  .strictObject({
    moodColorId: z.uuid().nullable().optional(),
    note: z
      .string()
      .trim()
      .max(MOOD_LIMITS.noteMax, `Keep the note under ${MOOD_LIMITS.noteMax} characters.`)
      .transform((v) => (v === "" ? null : v))
      .nullable()
      .optional(),
  })
  .refine((v) => v.moodColorId !== undefined || v.note !== undefined, "Nothing to change.");
export type SetMoodDayInput = z.input<typeof setMoodDaySchema>;
export type SetMoodDayData = z.output<typeof setMoodDaySchema>;
