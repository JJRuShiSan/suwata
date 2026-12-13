import { describe, expect, it } from "vitest";
import { calendarQuerySchema } from "./calendar.validator";

describe("calendarQuerySchema", () => {
  it("takes a YYYY-MM month", () => {
    expect(calendarQuerySchema.parse({ month: "2026-12" })).toEqual({ month: "2026-12" });
  });

  it("refuses anything else", () => {
    for (const month of ["2026-13", "2026-1", "december", ""]) {
      expect(calendarQuerySchema.safeParse({ month }).success).toBe(false);
    }
    expect(calendarQuerySchema.safeParse({}).success).toBe(false);
  });
});
