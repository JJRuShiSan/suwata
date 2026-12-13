import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  formatMonth,
  isMonth,
  monthGrid,
  monthOf,
  moveInCalendar,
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
    expect(formatLocalDate("2026-12-13", "date")).toBe("December 13, 2026");
    expect(formatLocalDate("2026-12-13", "weekday")).toBe("Sunday");
    expect(formatLocalDate("2026-01-01", "short")).toBe("Jan 1, 2026");
  });

  it("rejects an impossible date", () => {
    expect(() => formatLocalDate("2026-02-30")).toThrow(RangeError);
  });
});

describe("months", () => {
  it("recognises YYYY-MM months", () => {
    expect(isMonth("2026-12")).toBe(true);
    expect(isMonth("2026-13")).toBe(false);
    expect(isMonth("2026-1")).toBe(false);
  });

  it("finds a date's month and steps across years", () => {
    expect(monthOf("2026-12-13")).toBe("2026-12");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(addMonths("2026-03", -14)).toBe("2025-01");
  });

  it("names a month for people", () => {
    expect(formatMonth("2026-12")).toBe("December 2026");
  });
});

describe("monthGrid", () => {
  it("fills whole Sunday-first weeks around the month", () => {
    const weeks = monthGrid("2026-12"); // Dec 1, 2026 is a Tuesday; Dec 31 a Thursday
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual(["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"]);
    expect(weeks[4][6]).toBe("2027-01-02");
    expect(weeks.every((w) => w.length === 7)).toBe(true);
  });

  it("uses six weeks when the month needs them, and four when it fits", () => {
    expect(monthGrid("2026-08")).toHaveLength(6); // Aug 1 is a Saturday
    expect(monthGrid("2026-02")).toHaveLength(4); // Feb 1 is a Sunday, 28 days
  });
});

describe("moveInCalendar", () => {
  it("moves by day, week and month", () => {
    expect(moveInCalendar("ArrowRight", "2026-12-31")).toBe("2027-01-01");
    expect(moveInCalendar("ArrowUp", "2026-12-03")).toBe("2026-11-26");
    expect(moveInCalendar("Home", "2026-12-13")).toBe("2026-12-13"); // a Sunday
    expect(moveInCalendar("End", "2026-12-13")).toBe("2026-12-19");
    expect(moveInCalendar("PageDown", "2026-12-13")).toBe("2027-01-13");
  });

  it("keeps PageUp/PageDown inside a shorter month", () => {
    expect(moveInCalendar("PageDown", "2027-01-31")).toBe("2027-02-28");
    expect(moveInCalendar("PageUp", "2026-03-31")).toBe("2026-02-28");
  });

  it("ignores other keys", () => {
    expect(moveInCalendar("Enter", "2026-12-13")).toBeNull();
  });
});
