import { compareLocalDates, formatLocalDate, type LocalDate } from "@/lib/calendar";

export type ExportEntry = {
  title: string | null;
  body: string;
  tags: string[];
  localDate: LocalDate;
  status: "draft" | "published";
  visibility: "private" | "community";
};

/**
 * The member's entries as one Markdown file, oldest first: a heading per entry with its
 * date, then the entry exactly as written (entries are stored as Markdown).
 */
export function entriesToMarkdown(entries: readonly ExportEntry[], who: string | null, exportedOn: LocalDate): string {
  const sorted = [...entries].sort((a, b) => compareLocalDates(a.localDate, b.localDate));
  const parts = [
    who ? `# ${who}'s journal` : "# My journal",
    "",
    `Exported from Suwata on ${formatLocalDate(exportedOn, "date")}.`,
    "",
  ];
  for (const e of sorted) {
    const title = e.title?.trim();
    const date = formatLocalDate(e.localDate, "long");
    const notes = [
      title ? date : null,
      e.status === "draft" ? "Draft" : null,
      e.visibility === "community" ? "Shared with the community" : null,
    ].filter(Boolean);
    parts.push("---", "", `## ${title || date}`, "");
    if (notes.length > 0) parts.push(`*${notes.join(" · ")}*`, "");
    if (e.tags.length > 0) parts.push(`Tags: ${e.tags.join(", ")}`, "");
    parts.push(e.body.trim(), "");
  }
  if (sorted.length === 0) parts.push("No entries yet.", "");
  return parts.join("\n").replace(/\n{3,}/g, "\n\n");
}
