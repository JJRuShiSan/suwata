import { describe, expect, it } from "vitest";
import {
  addDays,
  compareLocalDates,
  dayOfWeek,
  formatLocalDate,
  daysBetween,
  isLocalDate,
  isValidTimeZone,
  monthBounds,
  toLocalDate,
  todayIn,
} from "./calendar";

describe("isValidTimeZone", () => {
  it("accepts IANA names and UTC", () => {
    expect(isValidTimeZone("Asia/Manila")).toBe(true);
    expect(isValidTimeZone("America/Los_Angeles")).toBe(true);
    expect(isValidTimeZone("UTC")).toBe(true);
  });

  it("rejects unknown or empty names", () => {
    expect(isValidTimeZone("Mars/Olympus_Mons")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
  });
});

describe("isLocalDate", () => {
  it("accepts real days", () => {
    expect(isLocalDate("2026-12-12")).toBe(true);
    expect(isLocalDate("2028-02-29")).toBe(true); // leap year
  });

  it("rejects impossible days and wrong formats", () => {
    expect(isLocalDate("2026-02-29")).toBe(false);
    expect(isLocalDate("2026-02-30")).toBe(false);
    expect(isLocalDate("2026-13-01")).toBe(false);
    expect(isLocalDate("2026-1-5")).toBe(false);
    expect(isLocalDate("12/12/2026")).toBe(false);
  });
});

describe("toLocalDate", () => {
  it("puts a late-night Manila entry on Manila's day, not UTC's", () => {
    // 17:30 UTC = 01:30 next day in Manila (UTC+8)
    const instant = new Date("2026-12-12T17:30:00Z");
    expect(toLocalDate(instant, "Asia/Manila")).toBe("2026-12-13");
    expect(toLocalDate(instant, "UTC")).toBe("2026-12-12");
  });

  it("puts an evening Los Angeles entry on LA's day", () => {
    // 05:00 UTC = 21:00 the previous day in LA (UTC-8 in December)
    expect(toLocalDate(new Date("2026-12-13T05:00:00Z"), "America/Los_Angeles")).toBe("2026-12-12");
  });

  it("handles daylight-saving changes", () => {
    // New York springs forward on 2026-03-08. 06:30 UTC is 01:30 EST, 07:30 UTC is 03:30 EDT.
    expect(toLocalDate(new Date("2026-03-08T06:30:00Z"), "America/New_York")).toBe("2026-03-08");
    expect(toLocalDate(new Date("2026-03-08T07:30:00Z"), "America/New_York")).toBe("2026-03-08");
    // 04:59 UTC on the 8th is still 23:59 EST on the 7th
    expect(toLocalDate(new Date("2026-03-08T04:59:00Z"), "America/New_York")).toBe("2026-03-07");
  });

  it("throws on an unknown timezone or invalid date", () => {
    expect(() => toLocalDate(new Date(), "Nowhere/Land")).toThrow(RangeError);
    expect(() => toLocalDate(new Date("nope"), "UTC")).toThrow(RangeError);
  });
});

describe("todayIn", () => {
  it("uses the injected clock", () => {
    expect(todayIn("Asia/Manila", new Date("2026-12-31T16:00:00Z"))).toBe("2027-01-01");
  });
});

describe("addDays", () => {
  it("crosses month, year and leap-day boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-12-12", 0)).toBe("2026-12-12");
  });

  it("is not affected by DST", () => {
    expect(addDays("2026-03-07", 1)).toBe("2026-03-08");
    expect(addDays("2026-11-01", 1)).toBe("2026-11-02");
  });

  it("rejects bad input", () => {
    expect(() => addDays("2026-02-30", 1)).toThrow(RangeError);
    expect(() => addDays("2026-12-12", 1.5)).toThrow(RangeError);
  });
});

describe("daysBetween", () => {
  it("counts whole days in either direction", () => {
    expect(daysBetween("2026-12-01", "2026-12-12")).toBe(11);
    expect(daysBetween("2026-12-12", "2026-12-01")).toBe(-11);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(daysBetween("2026-03-01", "2026-04-01")).toBe(31);
  });
});

describe("compareLocalDates", () => {
  it("sorts dates", () => {
    const sorted = ["2026-12-12", "2025-01-01", "2026-01-31"].sort(compareLocalDates);
    expect(sorted).toEqual(["2025-01-01", "2026-01-31", "2026-12-12"]);
    expect(compareLocalDates("2026-12-12", "2026-12-12")).toBe(0);
  });
});

describe("monthBounds", () => {
  it("returns the first and last day of the month", () => {
    expect(monthBounds("2026-12-12")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
    expect(monthBounds("2028-02-10")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(monthBounds("2026-02-10")).toEqual({ start: "2026-02-01", end: "2026-02-28" });
  });
});

describe("dayOfWeek", () => {
  it("returns 0 for Sunday through 6 for Saturday", () => {
    expect(dayOfWeek("2026-12-12")).toBe(6); // Saturday
    expect(dayOfWeek("2026-12-13")).toBe(0); // Sunday
  });
});

describe("formatLocalDate", () => {
  it("formats the day itself, whatever the machine's timezone", () => {
    expect(formatLocalDate("2026-12-13")).toBe("Sunday, December 13, 2026");
    expect(formatLocalDate("2026-01-01", "short")).toBe("Jan 1, 2026");
  });

  it("rejects an impossible date", () => {
    expect(() => formatLocalDate("2026-02-30")).toThrow(RangeError);
  });
});
