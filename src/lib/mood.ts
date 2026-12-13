/**
 * Mood helpers. Pure, no I/O, tested in mood.test.ts. The mood limits live here and
 * nowhere else (README → Rules).
 */

export const MOOD_LIMITS = {
  /** Moods a member can keep in their palette. */
  maxColors: 20,
  labelMax: 30,
  noteMax: 280,
} as const;

/**
 * The six moods every member starts with, in design system §8 Fill colours. The
 * migration seeds the same list (db/migrations/*_create-moods.js); keep them in step.
 */
export const DEFAULT_MOOD_COLORS = [
  { label: "Joyful", color: "#E9B23F" },
  { label: "Calm", color: "#6FB8A6" },
  { label: "Okay", color: "#B8AF9C" },
  { label: "Anxious", color: "#E39A5C" },
  { label: "Sad", color: "#7F9ED6" },
  { label: "Angry", color: "#D8685F" },
] as const;

const HEX_RE = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

/** True if `value` is a #RGB or #RRGGBB colour (the # is optional). */
export function isHexColor(value: string): boolean {
  return HEX_RE.test(value);
}

/** "#abc" or "aabbcc" → "#AABBCC", the form the database stores. */
export function normalizeHexColor(value: string): string {
  const m = HEX_RE.exec(value.trim());
  if (!m) throw new RangeError(`Not a hex colour: ${value}`);
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return `#${hex.toUpperCase()}`;
}

/** WCAG relative luminance of a hex colour, 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const h = normalizeHexColor(hex).slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Text that stays readable on a member's chosen colour, in either theme: the design
 * system's light-theme Ink or Surface, whichever contrasts more.
 */
export const ON_MOOD_DARK = "#2B2130";
export const ON_MOOD_LIGHT = "#FFFFFF";

export function textOnMoodColor(hex: string): typeof ON_MOOD_DARK | typeof ON_MOOD_LIGHT {
  return contrastRatio(hex, ON_MOOD_DARK) >= contrastRatio(hex, ON_MOOD_LIGHT) ? ON_MOOD_DARK : ON_MOOD_LIGHT;
}

/** The first default colour not already in use, or null when all six are taken. */
export function unusedDefaultColor(inUse: readonly string[]): string | null {
  const used = new Set(inUse.map((c) => normalizeHexColor(c)));
  return DEFAULT_MOOD_COLORS.find((d) => !used.has(d.color))?.color ?? null;
}

const DEFAULT_FILL_VARS: Record<string, string> = {
  "#E9B23F": "var(--color-mood-joyful)",
  "#6FB8A6": "var(--color-mood-calm)",
  "#B8AF9C": "var(--color-mood-okay)",
  "#E39A5C": "var(--color-mood-anxious)",
  "#7F9ED6": "var(--color-mood-sad)",
  "#D8685F": "var(--color-mood-angry)",
};

/**
 * The CSS colour for a mood. A default colour the member hasn't changed follows the
 * theme (design system §8 dark Fills); any other colour is the member's own, as is.
 */
export function moodColorCss(hex: string): string {
  return DEFAULT_FILL_VARS[normalizeHexColor(hex)] ?? normalizeHexColor(hex);
}

/** True when text on this colour needs to be large (≥ 20px bold) to reach WCAG AA. */
export function needsLargeText(hex: string): boolean {
  return contrastRatio(hex, textOnMoodColor(hex)) < 4.5;
}
