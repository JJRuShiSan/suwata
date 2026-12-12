import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  API_ERROR_STATUS,
  type ApiErrorCode,
  type ApiFailure,
  type ApiFieldErrors,
  type ApiSuccess,
} from "@/types/api";
import { AppError } from "./errors";

/**
 * Route-handler responses. A handler ends with one of:
 *   return apiSuccess(data)              // 200
 *   return apiSuccess(created, 201)      // created
 *   return apiValidationError(parsed.error)
 *   return handleApiError(err)           // in the catch block
 *
 * Every response is `private, no-store`: journal data must never sit in a shared cache.
 */

const NO_STORE = { "Cache-Control": "private, no-store" } as const;

export function apiSuccess<T>(data: T, status: 200 | 201 = 200): NextResponse<ApiSuccess<T>> {
  return NextResponse.json({ ok: true, data }, { status, headers: NO_STORE });
}

/** 204-style "done, nothing to return", still inside the envelope so the client parses one shape. */
export function apiNoContent(): NextResponse<ApiSuccess<null>> {
  return apiSuccess(null);
}

export function apiError(
  code: ApiErrorCode,
  message: string,
  fields?: ApiFieldErrors,
): NextResponse<ApiFailure> {
  const error = fields ? { code, message, fields } : { code, message };
  return NextResponse.json({ ok: false, error }, { status: API_ERROR_STATUS[code], headers: NO_STORE });
}

/** For a failed `schema.safeParse(...)`. Lists each field's messages, never the submitted values. */
export function apiValidationError(error: z.ZodError): NextResponse<ApiFailure> {
  return apiError("VALIDATION_ERROR", "Please check the highlighted fields.", zodFieldErrors(error));
}

export function zodFieldErrors(error: z.ZodError): ApiFieldErrors {
  const fields: ApiFieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";
    (fields[key] ??= []).push(issue.message);
  }
  return fields;
}

/** Postgres error codes worth turning into a friendly response. */
const PG_ERROR_MAP: Record<string, { code: ApiErrorCode; message: string }> = {
  "23505": { code: "CONFLICT", message: "That already exists." },
  "23503": { code: "BAD_REQUEST", message: "That refers to something that doesn't exist." },
  "23514": { code: "BAD_REQUEST", message: "That value isn't allowed." },
  "22023": { code: "BAD_REQUEST", message: "That value isn't allowed." },
  "42501": { code: "FORBIDDEN", message: "You can't do that." },
};

/** Drizzle wraps driver errors in `.cause`; walk the chain to find a Postgres code. */
function findPgCode(err: unknown): string | undefined {
  let current: unknown = err;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth++) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}

/**
 * The catch-all at the end of every route handler.
 *
 * Logs only the error's name, Postgres code and stack: never the message or details of
 * database errors, which can echo row values (entry text). See README → Content Rules.
 */
export function handleApiError(err: unknown): NextResponse<ApiFailure> {
  if (err instanceof AppError) return apiError(err.code, err.message, err.fields);
  if (err instanceof z.ZodError) return apiValidationError(err);

  const pgCode = findPgCode(err);
  const mapped = pgCode ? PG_ERROR_MAP[pgCode] : undefined;
  if (mapped) return apiError(mapped.code, mapped.message);

  const name = err instanceof Error ? err.name : typeof err;
  const stack = err instanceof Error ? err.stack?.split("\n").slice(1, 6).join("\n") : undefined;
  console.error(`[api] unhandled ${name}${pgCode ? ` (pg ${pgCode})` : ""}`, stack ?? "");

  return apiError("INTERNAL_ERROR", "Something went wrong on our side. Please try again.");
}
