/**
 * Tabs keyboard pattern (WAI-ARIA): Left/Right move between tabs and wrap round,
 * Home/End jump to the ends. Returns the tab to select, or null for any other key.
 */
export function nextTabIndex(key: string, index: number, count: number): number | null {
  const last = count - 1;
  switch (key) {
    case "ArrowRight":
      return index === last ? 0 : index + 1;
    case "ArrowLeft":
      return index === 0 ? last : index - 1;
    case "Home":
      return 0;
    case "End":
      return last;
    default:
      return null;
  }
}
