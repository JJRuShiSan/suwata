import { describe, expect, it } from "vitest";
import {
  createMoodColorSchema,
  moodMonthQuerySchema,
  setMoodDaySchema,
  updateMoodColorSchema,
} from "./moods.validator";

describe("mood colour input", () => {
  it("trims the name and normalises the colour", () => {
    expect(createMoodColorSchema.parse({ label: "  Hopeful ", color: "#abc" })).toEqual({
      label: "Hopeful",
      color: "#AABBCC",
    });
  });

  it("needs a name of 1–30 characters and a real colour", () => {
    expect(createMoodColorSchema.safeParse({ label: "  ", color: "#ABCDEF" }).success).toBe(false);
    expect(createMoodColorSchema.safeParse({ label: "x".repeat(31), color: "#ABCDEF" }).success).toBe(false);
    expect(createMoodColorSchema.safeParse({ label: "Ok", color: "red" }).success).toBe(false);
    expect(createMoodColorSchema.safeParse({ label: "Ok", color: "#ABCDEF", extra: 1 }).success).toBe(false);
  });

  it("changes a name or a colour, but not nothing", () => {
    expect(updateMoodColorSchema.parse({ color: "e9b23f" })).toEqual({ color: "#E9B23F" });
    expect(updateMoodColorSchema.safeParse({}).success).toBe(false);
  });
});

describe("mood days", () => {
  it("takes a month like 2026-12", () => {
    expect(moodMonthQuerySchema.safeParse({ month: "2026-12" }).success).toBe(true);
    expect(moodMonthQuerySchema.safeParse({ month: "2026-13" }).success).toBe(false);
  });

  it("sets or clears a mood and a note; an empty note is no note", () => {
    const id = "6f1d1e0a-3c1b-4c55-9a3e-0a1b2c3d4e5f";
    expect(setMoodDaySchema.parse({ moodColorId: id })).toEqual({ moodColorId: id });
    expect(setMoodDaySchema.parse({ moodColorId: null, note: "   " })).toEqual({ moodColorId: null, note: null });
    expect(setMoodDaySchema.parse({ note: " tired but fine " })).toEqual({ note: "tired but fine" });
  });

  it("refuses long notes, bad ids and empty changes", () => {
    expect(setMoodDaySchema.safeParse({ note: "x".repeat(281) }).success).toBe(false);
    expect(setMoodDaySchema.safeParse({ moodColorId: "nope" }).success).toBe(false);
    expect(setMoodDaySchema.safeParse({}).success).toBe(false);
  });
});
