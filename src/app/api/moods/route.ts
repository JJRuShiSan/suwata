import type { NextRequest } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { getMoodMonth } from "@/services/moods.service";
import { moodMonthQuerySchema } from "@/validators/moods.validator";

/** The days of a month with a mood or a note. ?month=YYYY-MM */
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const parsed = moodMonthQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await getMoodMonth(user.id, parsed.data.month));
  } catch (err) {
    return handleApiError(err);
  }
}
