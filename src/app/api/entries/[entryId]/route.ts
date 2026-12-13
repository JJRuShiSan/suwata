import { z } from "zod";
import { requireUser } from "@/lib/api/auth";
import { notFound } from "@/lib/api/errors";
import { apiNoContent, apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { deleteEntry, getMyEntry, updateEntry } from "@/services/entries.service";
import { updateEntrySchema } from "@/validators/entries.validator";

type Params = { params: Promise<{ entryId: string }> };

/** A malformed id can't be an entry; answer like any other missing one. */
async function entryIdFrom(params: Params["params"]): Promise<string> {
  const { entryId } = await params;
  if (!z.uuid().safeParse(entryId).success) throw notFound("We couldn't find that entry.");
  return entryId;
}

/** One of the signed-in member's own entries, in full. */
export async function GET(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    return apiSuccess(await getMyEntry(user.id, await entryIdFrom(params)));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Autosave title/body, or publish with { status: "published" }. */
export async function PATCH(request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const entryId = await entryIdFrom(params);
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = updateEntrySchema.safeParse(body);
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await updateEntry(user.id, entryId, parsed.data));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Soft-delete one of the member's own entries. */
export async function DELETE(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    await deleteEntry(user.id, await entryIdFrom(params));
    return apiNoContent();
  } catch (err) {
    return handleApiError(err);
  }
}
