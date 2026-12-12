import { requireUser } from "@/lib/api/auth";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getMyStreak } from "@/services/entries.service";

/** The signed-in member's writing streak, in their own timezone. */
export async function GET() {
  try {
    const user = await requireUser();
    return apiSuccess(await getMyStreak(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}
