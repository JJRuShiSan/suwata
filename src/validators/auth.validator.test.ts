import { describe, expect, it } from "vitest";
import { safeNextPath, signInSchema } from "./auth.validator";

describe("signInSchema", () => {
  it("trims the identifier and requires both fields", () => {
    expect(signInSchema.parse({ identifier: "  jehu ", password: "x" }).identifier).toBe("jehu");
    expect(signInSchema.safeParse({ identifier: " ", password: "x" }).success).toBe(false);
    expect(signInSchema.safeParse({ identifier: "jehu", password: "" }).success).toBe(false);
  });

  it("does not trim the password", () => {
    expect(signInSchema.parse({ identifier: "a", password: " p " }).password).toBe(" p ");
  });
});

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/journals/new")).toBe("/journals/new");
    expect(safeNextPath("/calendar?month=2026-12")).toBe("/calendar?month=2026-12");
  });

  it("falls back for anything that could leave the site or loop", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "evil", "", null, undefined, 42, "/login", "/signup/confirm", "/api/users/me"]) {
      expect(safeNextPath(bad), String(bad)).toBe("/home");
    }
  });
});
