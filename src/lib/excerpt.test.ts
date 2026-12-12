import { describe, expect, it } from "vitest";
import { excerpt } from "./excerpt";

describe("excerpt", () => {
  it("turns Markdown into one line of plain text", () => {
    expect(excerpt("# A good day\n\nI **finally** went to the [sea](https://x.y).\n\n- tea\n- rest")).toBe(
      "A good day I finally went to the sea. tea rest",
    );
  });

  it("drops pictures", () => {
    expect(excerpt("Before ![sunset](media/1.jpg) after")).toBe("Before after");
  });

  it("shortens at a word boundary with an ellipsis", () => {
    const out = excerpt("word ".repeat(100), 30);
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(31);
    expect(out).not.toMatch(/\s…$/);
  });

  it("is empty for an empty body", () => {
    expect(excerpt("   ")).toBe("");
  });
});
