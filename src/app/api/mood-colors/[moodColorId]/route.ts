import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { notFound } from "@/lib/api/errors";
import { apiNoContent, apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { deleteMoodColor, updateMoodColor } from "@/services/moods.service";
import { updateMoodColorSchema } from "@/validators/moods.validator";

type Params = { params: Promise<{ moodColorId: string }> };

/** A malformed id can't be a mood; answer like any other missing one. */
async function idFrom(params: Params["params"]): Promise<string> {
  const { moodColorId } = await params;
  if (!z.uuid().safeParse(moodColorId).success) throw notFound("We couldn't find that mood.");
  return moodColorId;
}

/** Rename or recolour a mood. */
export async function PATCH(request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const id = await idFrom(params);
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = updateMoodColorSchema.safeParse(body);
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await updateMoodColor(user.id, id, parsed.data));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Remove a mood; days that had it keep their notes. */
export async function DELETE(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    await deleteMoodColor(user.id, await idFrom(params));
    return apiNoContent();
  } catch (err) {
    return handleApiError(err);
  }
}
