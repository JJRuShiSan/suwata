import { requireUser } from "@/lib/api/auth";
import { notFound } from "@/lib/api/errors";
import { isLocalDate } from "@/lib/calendar";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { setMoodDay } from "@/services/moods.service";
import { setMoodDaySchema } from "@/validators/moods.validator";

type Params = { params: Promise<{ date: string }> };

/** Set a day's mood and/or note (YYYY-MM-DD). Setting it again updates the day. */
export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { date } = await params;
    if (!isLocalDate(date)) throw notFound("We couldn't find that day.");
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = setMoodDaySchema.safeParse(body);
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await setMoodDay(user.id, date, parsed.data));
  } catch (err) {
    return handleApiError(err);
  }
}
