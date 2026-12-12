import { describe, expect, it } from "vitest";
import { currentStreak, wroteToday } from "./streak";

describe("currentStreak", () => {
  const today = "2026-12-13";

  it("is 0 with no entries, or when the last one was two days ago", () => {
    expect(currentStreak([], today)).toBe(0);
    expect(currentStreak(["2026-12-11"], today)).toBe(0);
  });

  it("counts consecutive days ending today", () => {
    expect(currentStreak(["2026-12-13", "2026-12-12", "2026-12-11", "2026-12-09"], today)).toBe(3);
  });

  it("stays alive when the last entry was yesterday", () => {
    expect(currentStreak(["2026-12-12", "2026-12-11"], today)).toBe(2);
  });

  it("ignores order and duplicates, and crosses months", () => {
    expect(currentStreak(["2026-12-01", "2026-11-30", "2026-12-01", "2026-11-29"], "2026-12-01")).toBe(3);
  });

  it("knows whether today is written", () => {
    expect(wroteToday(["2026-12-12"], today)).toBe(false);
    expect(wroteToday(["2026-12-12", today], today)).toBe(true);
  });
});
