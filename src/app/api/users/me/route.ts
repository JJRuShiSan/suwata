import { requireUser } from "@/lib/api/auth";
import { apiNoContent, apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { createClient } from "@/lib/supabase/server";
import { deleteAccount } from "@/services/account.service";
import { getMe, updateMe } from "@/services/users.service";
import { deleteAccountSchema, updateMeSchema } from "@/validators/users.validator";

/** The signed-in member's profile. */
export async function GET() {
  try {
    const user = await requireUser();
    return apiSuccess(await getMe(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Update profile fields: username, displayName, bio, timezone, theme. */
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

/**
 * Delete the account and everything in it, at once. The body carries the member's
 * username, typed to confirm. Photos go first (they live in storage, outside the
 * database cascade), then the account, then this browser's session.
 */
export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) return apiValidationError(parsed.error);
    await deleteAccount(user.id, parsed.data.confirm);
    await (await createClient()).auth.signOut({ scope: "local" }).catch(() => undefined);
    return apiNoContent();
  } catch (err) {
    return handleApiError(err);
  }
}
