import type { NextRequest } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { createEntry, listMyEntries } from "@/services/entries.service";
import { createEntrySchema, listEntriesQuerySchema } from "@/validators/entries.validator";

/** The signed-in member's own entries, newest first. ?limit=1–50 (default 20), ?offset to page. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const parsed = listEntriesQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await listMyEntries(user.id, parsed.data.limit, parsed.data.offset));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Start a private draft. Retrying with the same clientId returns the same entry. */
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = createEntrySchema.safeParse(body);
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await createEntry(user.id, parsed.data), 201);
  } catch (err) {
    return handleApiError(err);
  }
}
