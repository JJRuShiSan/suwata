import { z } from "zod";
import { isMonth } from "@/lib/calendar";

/** GET /api/calendar query string. */
export const calendarQuerySchema = z.object({
  month: z.string().refine(isMonth, "Use a month like 2026-12."),
});
