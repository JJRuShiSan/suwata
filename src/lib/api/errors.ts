import { API_ERROR_STATUS, type ApiErrorCode, type ApiFieldErrors } from "@/types/api";

/**
 * An expected failure with a code the client understands.
 * Services throw these; handleApiError turns them into the envelope.
 * It carries no Request/Response, so services stay HTTP-free.
 *
 * `message` is shown to the member: keep it plain and never include entry text.
 */
export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly fields?: ApiFieldErrors;

  constructor(code: ApiErrorCode, message: string, fields?: ApiFieldErrors) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.fields = fields;
  }

  get status(): number {
    return API_ERROR_STATUS[this.code];
  }
}

export const badRequest = (message = "That request isn't valid.") => new AppError("BAD_REQUEST", message);
export const unauthorized = (message = "Please sign in to continue.") => new AppError("UNAUTHORIZED", message);
export const forbidden = (message = "You can't do that.") => new AppError("FORBIDDEN", message);
export const notFound = (message = "We couldn't find that.") => new AppError("NOT_FOUND", message);
export const conflict = (message = "That already exists.") => new AppError("CONFLICT", message);

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}
