import { describe, expect, it } from "vitest";
import { uniqueById } from "./unique-by-id";

describe("uniqueById", () => {
  it("keeps the first of each id, in order", () => {
    const a = { id: "a", n: 1 };
    expect(uniqueById([a, { id: "b", n: 2 }, { id: "a", n: 3 }])).toEqual([a, { id: "b", n: 2 }]);
  });

  it("leaves a list without repeats as it is", () => {
    expect(uniqueById([{ id: "x" }, { id: "y" }])).toEqual([{ id: "x" }, { id: "y" }]);
    expect(uniqueById([])).toEqual([]);
  });
});
