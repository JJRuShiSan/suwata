import { describe, expect, it } from "vitest";
import { entriesToMarkdown, type ExportEntry } from "./export";

const entry = (over: Partial<ExportEntry>): ExportEntry => ({
  title: null,
  body: "Wrote today.",
  tags: [],
  localDate: "2026-12-13",
  status: "published",
  visibility: "private",
  ...over,
});

describe("entriesToMarkdown", () => {
  it("lists entries oldest first, each as written, with its date and state", () => {
    const md = entriesToMarkdown(
      [
        entry({ title: "Rainy Sunday", body: "**Tea** and a book.", localDate: "2026-12-13", tags: ["home"] }),
        entry({ body: "First page.", localDate: "2026-12-01", status: "draft", visibility: "private" }),
      ],
      "Ana",
      "2026-12-15",
    );
    expect(md.startsWith("# Ana's journal\n\nExported from Suwata on December 15, 2026.")).toBe(true);
    expect(md.indexOf("First page.")).toBeLessThan(md.indexOf("Tea"));
    expect(md).toContain("## Tuesday, December 1, 2026\n\n*Draft*\n\nFirst page.");
    expect(md).toContain("## Rainy Sunday\n\n*Sunday, December 13, 2026*\n\nTags: home\n\n**Tea** and a book.");
    expect(md).not.toMatch(/\n{3,}/);
  });

  it("says so when there is nothing yet", () => {
    expect(entriesToMarkdown([], "Ana", "2026-12-15")).toContain("No entries yet.");
  });
});

describe("entriesToMarkdown heading", () => {
  it("says My journal when the member has no name yet", () => {
    expect(entriesToMarkdown([], null, "2026-12-15").startsWith("# My journal\n")).toBe(true);
  });
});
