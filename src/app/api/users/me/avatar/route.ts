import { NextResponse } from "next/server";
import { requireUser } from "@/lib/api/auth";
import { AppError, badRequest, notFound } from "@/lib/api/errors";
import { AVATAR_LIMITS } from "@/lib/avatar";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { readAvatar, removeAvatar, setAvatar } from "@/services/avatars.service";

/**
 * The member's own profile photo. The address carries the photo's path (?v=…), which
 * changes with every new photo, so the browser may keep it for good, but only when that
 * path is the current photo's. A stale address is answered without caching.
 */
export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const found = await readAvatar(user.id);
    if (!found) throw notFound("No photo yet.");
    const current = new URL(request.url).searchParams.get("v") === found.path;
    return new NextResponse(found.photo, {
      headers: {
        "Content-Type": found.photo.type || "application/octet-stream",
        "Cache-Control": current ? "private, max-age=31536000, immutable" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

/** Upload a new photo (multipart form, field "photo"): JPEG, PNG or WebP, up to 2 MB. */
export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    // Refuse an oversized body before reading it (the form adds a little to the photo).
    const length = Number(request.headers.get("content-length") ?? NaN);
    if (!Number.isFinite(length) || length > AVATAR_LIMITS.maxBytes + 64 * 1024) {
      throw new AppError("PAYLOAD_TOO_LARGE", "Choose a photo under 2 MB.");
    }
    const form = await request.formData().catch(() => null);
    const photo = form?.get("photo");
    if (!(photo instanceof File)) throw badRequest("Choose a photo to upload.");
    return apiSuccess(await setAvatar(user.id, photo));
  } catch (err) {
    return handleApiError(err);
  }
}

/** Remove the photo. */
export async function DELETE() {
  try {
    const user = await requireUser();
    return apiSuccess(await removeAvatar(user.id));
  } catch (err) {
    return handleApiError(err);
  }
}
