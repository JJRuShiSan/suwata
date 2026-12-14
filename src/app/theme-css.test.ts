import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** The dark tokens appear twice in globals.css: for the OS setting and for a chosen Dark theme. */
const css = readFileSync(join(__dirname, "globals.css"), "utf8");

function declarations(after: string): string[] {
  const start = css.indexOf(after);
  expect(start).toBeGreaterThan(-1);
  const open = css.indexOf("{", start + after.length - 1);
  const close = css.indexOf("}", open);
  return css
    .slice(open + 1, close)
    .split(";")
    .map((d) => d.trim())
    .filter((d) => d.startsWith("--"));
}

describe("dark theme tokens", () => {
  it("are the same whether dark comes from the device or from the member's choice", () => {
    const fromDevice = declarations(':root:not([data-theme="light"]) {');
    const chosen = declarations(':root[data-theme="dark"] {');
    expect(fromDevice.length).toBeGreaterThan(40);
    expect(chosen).toEqual(fromDevice);
  });
});
