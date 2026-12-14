import { isApiResponse, type ApiErrorCode, type ApiFieldErrors } from "@/types/api";

/**
 * The single source of HTTP from the browser. Hooks in src/hooks call `api.*`;
 * components never call fetch directly.
 *
 * Resolves with `data` on success and throws ApiClientError otherwise, so TanStack
 * Query sees failures as errors.
 */

/** Server codes, plus two the client can hit before a valid envelope arrives. */
export type ApiClientErrorCode = ApiErrorCode | "NETWORK_ERROR" | "INVALID_RESPONSE";

export class ApiClientError extends Error {
  readonly code: ApiClientErrorCode;
  /** HTTP status, or 0 when the request never reached the server. */
  readonly status: number;
  readonly fields?: ApiFieldErrors;

  constructor(code: ApiClientErrorCode, message: string, status: number, fields?: ApiFieldErrors) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

export function isApiClientError(value: unknown): value is ApiClientError {
  return value instanceof ApiClientError;
}

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export type RequestOptions = {
  signal?: AbortSignal;
  /** Extra query-string values; undefined values are skipped. */
  query?: Record<string, string | number | boolean | undefined>;
};

function withQuery(path: string, query: RequestOptions["query"]): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const qs = params.toString();
  if (!qs) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${qs}`;
}

async function request<T>(method: Method, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  if (!path.startsWith("/api/")) {
    throw new Error(`api client paths must start with /api/ (got ${path})`);
  }

  let response: Response;
  try {
    response = await fetch(withQuery(path, options.query), {
      method,
      // A FormData body (file upload) sets its own multipart Content-Type.
      headers:
        body === undefined || body instanceof FormData
          ? { Accept: "application/json" }
          : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiClientError("NETWORK_ERROR", "You seem to be offline. Please check your connection.", 0);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  if (!isApiResponse(payload)) {
    throw new ApiClientError("INVALID_RESPONSE", "Something went wrong on our side. Please try again.", response.status);
  }

  if (!payload.ok) {
    const { code, message, fields } = payload.error;
    throw new ApiClientError(code, message, response.status, fields);
  }

  return payload.data as T;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>("GET", path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>("POST", path, body ?? {}, options),
  patch: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>("PATCH", path, body, options),
  put: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>("PUT", path, body, options),
  delete: <T = null>(path: string, options?: RequestOptions & { body?: unknown }) =>
    request<T>("DELETE", path, options?.body, options),
};
