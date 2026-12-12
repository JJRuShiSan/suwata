import { describe, expect, it } from "vitest";
import { safeNextPath, signInSchema, signUpSchema } from "./auth.validator";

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

describe("signUpSchema", () => {
  const ok = { email: " ana@example.com ", username: " ana_writes ", password: "longenough" };

  it("trims email and username", () => {
    expect(signUpSchema.parse(ok)).toEqual({ email: "ana@example.com", username: "ana_writes", password: "longenough" });
  });

  it("names the field that is wrong", () => {
    const fieldOf = (input: object) => signUpSchema.safeParse({ ...ok, ...input }).error?.issues[0]?.path[0];
    expect(fieldOf({ email: "" })).toBe("email");
    expect(fieldOf({ email: "not-an-email" })).toBe("email");
    expect(fieldOf({ username: "ab" })).toBe("username");
    expect(fieldOf({ username: "has space" })).toBe("username");
    expect(fieldOf({ password: "short" })).toBe("password");
    expect(fieldOf({ password: "x".repeat(73) })).toBe("password");
  });

  it("asks for an empty field rather than calling it invalid", () => {
    const messages = signUpSchema.safeParse({ email: "", username: "", password: "" }).error?.issues.map((i) => i.message);
    expect(messages).toEqual(["Enter your email address.", "Choose a username.", "Choose a password."]);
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
