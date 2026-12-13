import type { NextRequest } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { getCalendarMonth } from "@/services/calendar.service";
import { calendarQuerySchema } from "@/validators/calendar.validator";

/** What's on each day of a month for the signed-in member. ?month=YYYY-MM */
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const parsed = calendarQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await getCalendarMonth(user.id, parsed.data.month));
  } catch (err) {
    return handleApiError(err);
  }
}
