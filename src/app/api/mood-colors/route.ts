import { requireUser } from "@/lib/api/auth";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { createMoodColor, listMoodColors } from "@/services/moods.service";
import { createMoodColorSchema } from "@/validators/moods.validator";

/** The signed-in member's own moods (name + colour), in their order. */
export async function GET() {
  try {
    const user = await requireUser();
    return apiSuccess(await listMoodColors(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Add a mood. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = createMoodColorSchema.safeParse(body);
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await createMoodColor(user.id, parsed.data), 201);
  } catch (err) {
    return handleApiError(err);
  }
}
