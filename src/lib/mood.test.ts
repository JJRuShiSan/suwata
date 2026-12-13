import { describe, expect, it } from "vitest";
import {
  DEFAULT_MOOD_COLORS,
  ON_MOOD_DARK,
  ON_MOOD_LIGHT,
  contrastRatio,
  isHexColor,
  moodColorCss,
  needsLargeText,
  unusedDefaultColor,
  normalizeHexColor,
  textOnMoodColor,
} from "./mood";

describe("hex colours", () => {
  it("accepts #RGB and #RRGGBB, with or without #", () => {
    for (const c of ["#abc", "abc", "#A1B2C3", "a1b2c3"]) expect(isHexColor(c)).toBe(true);
    for (const c of ["#abcd", "red", "#GGGGGG", ""]) expect(isHexColor(c)).toBe(false);
  });

  it("normalises to uppercase #RRGGBB", () => {
    expect(normalizeHexColor("#abc")).toBe("#AABBCC");
    expect(normalizeHexColor(" e9b23f ")).toBe("#E9B23F");
    expect(() => normalizeHexColor("blue")).toThrow(RangeError);
  });
});

describe("contrast", () => {
  it("matches the WCAG extremes", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(contrastRatio("#777777", "#777777")).toBe(1);
  });

  it("picks dark text on light colours and light text on dark ones", () => {
    expect(textOnMoodColor("#FCEBC2")).toBe(ON_MOOD_DARK);
    expect(textOnMoodColor("#2E4C84")).toBe(ON_MOOD_LIGHT);
    expect(textOnMoodColor("#000000")).toBe(ON_MOOD_LIGHT);
  });

  it("keeps the default moods readable: 4.5:1 or better, except Angry at 4.45:1", () => {
    for (const { label, color } of DEFAULT_MOOD_COLORS) {
      const ratio = contrastRatio(color, textOnMoodColor(color));
      expect(ratio).toBeGreaterThanOrEqual(label === "Angry" ? 4.4 : 4.5);
    }
  });

  it("always picks whichever text colour contrasts more", () => {
    for (const color of ["#D8685F", "#123456", "#FEDCBA", "#808080"]) {
      const chosen = contrastRatio(color, textOnMoodColor(color));
      expect(chosen).toBeGreaterThanOrEqual(contrastRatio(color, ON_MOOD_DARK));
      expect(chosen).toBeGreaterThanOrEqual(contrastRatio(color, ON_MOOD_LIGHT));
    }
  });
});

describe("unusedDefaultColor", () => {
  it("offers the first default colour not in use, or none when all are taken", () => {
    expect(unusedDefaultColor([])).toBe("#E9B23F");
    expect(unusedDefaultColor(["#e9b23f", "#6FB8A6"])).toBe("#B8AF9C");
    expect(unusedDefaultColor(DEFAULT_MOOD_COLORS.map((d) => d.color))).toBeNull();
  });
});

describe("moodColorCss", () => {
  it("lets untouched defaults follow the theme, and keeps the member's own colours", () => {
    expect(moodColorCss("#e9b23f")).toBe("var(--color-mood-joyful)");
    expect(moodColorCss("#123abc")).toBe("#123ABC");
  });
});

describe("needsLargeText", () => {
  it("flags colours where normal text falls under 4.5:1", () => {
    expect(needsLargeText("#D8685F")).toBe(true);
    expect(needsLargeText("#E9B23F")).toBe(false);
  });
});
