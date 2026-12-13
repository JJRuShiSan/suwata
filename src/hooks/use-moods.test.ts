import { describe, expect, it } from "vitest";
import { withMoodDay } from "./use-moods";

const day = (date: string, moodColorId: string | null, note: string | null = null) => ({ date, moodColorId, note });

describe("withMoodDay (optimistic month update)", () => {
  it("adds a day in date order", () => {
    expect(withMoodDay([day("2026-12-01", "a"), day("2026-12-20", "b")], "2026-12-13", { moodColorId: "c" })).toEqual([
      day("2026-12-01", "a"),
      day("2026-12-13", "c"),
      day("2026-12-20", "b"),
    ]);
  });

  it("changes one field and keeps the other", () => {
    expect(withMoodDay([day("2026-12-13", "a", "tired")], "2026-12-13", { moodColorId: "b" })).toEqual([
      day("2026-12-13", "b", "tired"),
    ]);
    expect(withMoodDay([day("2026-12-13", "a", "tired")], "2026-12-13", { note: "  " })).toEqual([day("2026-12-13", "a")]);
  });

  it("drops a day left with no mood and no note", () => {
    expect(withMoodDay([day("2026-12-13", "a")], "2026-12-13", { moodColorId: null })).toEqual([]);
  });
});
