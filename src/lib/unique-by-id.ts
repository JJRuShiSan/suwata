/**
 * Drops repeats, keeping the first. Offset pages can overlap when an entry is added
 * elsewhere while a list is open; a card must never show twice.
 */
export function uniqueById<T extends { id: string }>(items: readonly T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)));
}
