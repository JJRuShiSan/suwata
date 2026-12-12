/**
 * The HTTP envelope. Every /api route responds with ApiResponse<T>, and the browser
 * reads every response through src/lib/api/client.ts.
 *
 *   success: { ok: true,  data: T }
 *   failure: { ok: false, error: { code, message, fields? } }
 */

export const API_ERROR_STATUS = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  VALIDATION_ERROR: 422,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
} as const;

/** Error codes a route can return. The client switches on these, never on `message`. */
export type ApiErrorCode = keyof typeof API_ERROR_STATUS;

/** Per-field messages, e.g. { title: ["Title is too long"] }. Only on VALIDATION_ERROR. */
export type ApiFieldErrors = Record<string, string[]>;

export type ApiError = {
  code: ApiErrorCode;
  /** Safe to show to the member. Never contains entry text or other private data. */
  message: string;
  fields?: ApiFieldErrors;
};

export type ApiSuccess<T> = { ok: true; data: T };
export type ApiFailure = { ok: false; error: ApiError };
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return typeof value === "string" && Object.hasOwn(API_ERROR_STATUS, value);
}

/** True if `value` has the envelope's shape. Used to read responses defensively. */
export function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  if (typeof value !== "object" || value === null || !("ok" in value)) return false;
  const v = value as Record<string, unknown>;
  if (v.ok === true) return "data" in v;
  if (v.ok !== false || typeof v.error !== "object" || v.error === null) return false;
  const e = v.error as Record<string, unknown>;
  return isApiErrorCode(e.code) && typeof e.message === "string";
}
