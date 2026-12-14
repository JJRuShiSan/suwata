/** Light, Dark, or "system": match the device (prefers-color-scheme). */
export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/** This device's copy of the member's theme, read before the first paint. */
export const THEME_STORAGE_KEY = "suwata-theme";

/**
 * Runs in <head> before the page paints, so a chosen theme never flashes the other one.
 * Keep it tiny and dependency-free: it is inlined as a string.
 */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

/** Apply a theme to the page and remember it on this device. Browser only. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  try {
    if (theme === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Private mode or storage off: the theme still applies to this page.
  }
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
}
