import { z } from "zod";

export const ENTRY_LIST_LIMITS = { default: 20, max: 50 } as const;

/** GET /api/entries query string. */
export const listEntriesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(ENTRY_LIST_LIMITS.max).default(ENTRY_LIST_LIMITS.default),
});

export type ListEntriesQuery = z.output<typeof listEntriesQuerySchema>;
