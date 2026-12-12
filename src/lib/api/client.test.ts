import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiClientError } from "./client";

function mockFetch(impl: (url: string, init: RequestInit) => Promise<Response>) {
  const fn = vi.fn(impl);
  vi.stubGlobal("fetch", fn);
  return fn;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

describe("api client", () => {
  it("returns data on success", async () => {
    mockFetch(async () => json({ ok: true, data: { id: "e1" } }));
    await expect(api.get<{ id: string }>("/api/entries/e1")).resolves.toEqual({ id: "e1" });
  });

  it("sends JSON bodies, same-origin credentials and no-store", async () => {
    const fetchFn = mockFetch(async () => json({ ok: true, data: null }, 201));
    await api.post("/api/entries", { title: "Hi" });

    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe("/api/entries");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ title: "Hi" }));
    expect(init.credentials).toBe("same-origin");
    expect(init.cache).toBe("no-store");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("adds query parameters and skips undefined ones", async () => {
    const fetchFn = mockFetch(async () => json({ ok: true, data: [] }));
    await api.get("/api/entries", { query: { tab: "community", cursor: undefined, limit: 20 } });
    expect(fetchFn.mock.calls[0][0]).toBe("/api/entries?tab=community&limit=20");
  });

  it("throws ApiClientError with code, status and fields on failure", async () => {
    mockFetch(async () =>
      json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Check it", fields: { title: ["Too long"] } } }, 422),
    );
    const err = await api.patch("/api/entries/e1", {}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiClientError);
    expect(err).toMatchObject({ code: "VALIDATION_ERROR", status: 422, message: "Check it", fields: { title: ["Too long"] } });
  });

  it("reports NETWORK_ERROR when fetch rejects", async () => {
    mockFetch(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(api.get("/api/health")).rejects.toMatchObject({ code: "NETWORK_ERROR", status: 0 });
  });

  it("reports INVALID_RESPONSE for non-envelope bodies (e.g. an HTML error page)", async () => {
    mockFetch(async () => new Response("<html>502</html>", { status: 502 }));
    await expect(api.get("/api/health")).rejects.toMatchObject({ code: "INVALID_RESPONSE", status: 502 });
  });

  it("lets aborts through untouched", async () => {
    mockFetch(async () => {
      throw new DOMException("aborted", "AbortError");
    });
    await expect(api.get("/api/health")).rejects.toMatchObject({ name: "AbortError" });
  });

  it("refuses paths outside /api/", async () => {
    await expect(api.get("https://example.com/x")).rejects.toThrow(/must start with \/api\//);
  });
});
