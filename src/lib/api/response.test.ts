import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { isApiResponse } from "@/types/api";
import { AppError, notFound } from "./errors";
import { apiError, apiSuccess, apiValidationError, handleApiError } from "./response";

afterEach(() => vi.restoreAllMocks());

describe("apiSuccess", () => {
  it("wraps data with ok: true, status 200 and no-store", async () => {
    const res = apiSuccess({ id: "1" });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(await res.json()).toEqual({ ok: true, data: { id: "1" } });
  });

  it("supports 201 for created resources", () => {
    expect(apiSuccess({}, 201).status).toBe(201);
  });
});

describe("apiError", () => {
  it("maps the code to its HTTP status", async () => {
    const res = apiError("NOT_FOUND", "Gone");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ ok: false, error: { code: "NOT_FOUND", message: "Gone" } });
  });
});

describe("apiValidationError", () => {
  it("returns 422 with per-field messages and no submitted values", async () => {
    const schema = z.object({ title: z.string().max(3), tags: z.array(z.string()).max(1) });
    const parsed = schema.safeParse({ title: "secret diary text", tags: ["a", "b"] });
    if (parsed.success) throw new Error("expected failure");

    const res = apiValidationError(parsed.error);
    const body = await res.json();
    expect(res.status).toBe(422);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(body.error.fields).sort()).toEqual(["tags", "title"]);
    expect(JSON.stringify(body)).not.toContain("secret diary text");
  });
});

describe("handleApiError", () => {
  it("passes AppError through", async () => {
    const res = handleApiError(notFound("No such entry."));
    expect(res.status).toBe(404);
    expect((await res.json()).error).toEqual({ code: "NOT_FOUND", message: "No such entry." });
  });

  it("keeps AppError fields", async () => {
    const res = handleApiError(new AppError("VALIDATION_ERROR", "Check it", { username: ["Taken"] }));
    expect((await res.json()).error.fields).toEqual({ username: ["Taken"] });
  });

  it("maps a wrapped Postgres unique violation to CONFLICT", async () => {
    const pgError = Object.assign(new Error('duplicate key value violates unique constraint ... Key (title)=(my secret)'), { code: "23505" });
    const drizzleError = Object.assign(new Error("Failed query"), { cause: pgError });
    const res = handleApiError(drizzleError);
    const body = await res.json();
    expect(res.status).toBe(409);
    expect(body.error.code).toBe("CONFLICT");
    expect(JSON.stringify(body)).not.toContain("my secret");
  });

  it("hides unknown errors and never logs their message", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = handleApiError(new Error("row contained: Dear diary, today I..."));
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(body)).not.toContain("Dear diary");
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).not.toContain("Dear diary");
  });

  it("handles non-Error throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(handleApiError("boom").status).toBe(500);
  });
});

describe("isApiResponse", () => {
  it("recognises both shapes and rejects others", () => {
    expect(isApiResponse({ ok: true, data: null })).toBe(true);
    expect(isApiResponse({ ok: false, error: { code: "NOT_FOUND", message: "x" } })).toBe(true);
    expect(isApiResponse({ ok: false, error: { code: "TEAPOT", message: "x" } })).toBe(false);
    expect(isApiResponse({ ok: true })).toBe(false);
    expect(isApiResponse("<html>")).toBe(false);
    expect(isApiResponse(null)).toBe(false);
  });
});
