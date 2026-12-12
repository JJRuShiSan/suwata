import { requireUser } from "@/lib/api/auth";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { getMe, updateMe } from "@/services/users.service";
import { updateMeSchema } from "@/validators/users.validator";

/** The signed-in member's profile. */
export async function GET() {
  try {
    const user = await requireUser();
    return apiSuccess(await getMe(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Update profile fields: username, displayName, bio, timezone. */
export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = updateMeSchema.safeParse(body);
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await updateMe(user.id, parsed.data));
  } catch (err) {
    return handleApiError(err);
  }
}
