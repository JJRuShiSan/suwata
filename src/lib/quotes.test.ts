import { describe, expect, it } from "vitest";
import { QUOTES, quoteFor } from "./quotes";

describe("quoteFor", () => {
  it("gives the same quote all day and a different one the next day", () => {
    expect(quoteFor("2026-12-13")).toBe(quoteFor("2026-12-13"));
    expect(quoteFor("2026-12-13")).not.toBe(quoteFor("2026-12-14"));
  });

  it("cycles through every quote, also for dates before the epoch", () => {
    const seen = new Set(Array.from({ length: QUOTES.length }, (_, i) => quoteFor(`2026-01-${String(i + 1).padStart(2, "0")}`)));
    expect(seen.size).toBe(QUOTES.length);
    expect(QUOTES).toContain(quoteFor("2025-06-01"));
  });
});
