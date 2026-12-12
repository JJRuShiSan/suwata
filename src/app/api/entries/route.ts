import type { NextRequest } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { listMyEntries } from "@/services/entries.service";
import { listEntriesQuerySchema } from "@/validators/entries.validator";

/** The signed-in member's own entries, newest first. ?limit=1–50 (default 20). */
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const parsed = listEntriesQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await listMyEntries(user.id, parsed.data.limit));
  } catch (err) {
    return handleApiError(err);
  }
}
