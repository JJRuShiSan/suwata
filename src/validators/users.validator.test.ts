import { describe, expect, it } from "vitest";
import { deleteAccountSchema, updateMeSchema, usernameSchema } from "./users.validator";

describe("usernameSchema", () => {
  it("accepts 3–30 letters, numbers and underscores, trimmed", () => {
    expect(usernameSchema.parse("jehu_01")).toBe("jehu_01");
    expect(usernameSchema.parse("  Jehu  ")).toBe("Jehu");
    expect(usernameSchema.safeParse("a".repeat(30)).success).toBe(true);
  });

  it("rejects too short, too long and other characters", () => {
    for (const bad of ["ab", "a".repeat(31), "jehu ruiz", "jehu-ruiz", "jehu.r", "héllo", ""]) {
      expect(usernameSchema.safeParse(bad).success, bad).toBe(false);
    }
  });
});

describe("updateMeSchema", () => {
  it("accepts a single field", () => {
    expect(updateMeSchema.parse({ timezone: "Asia/Manila" })).toEqual({ timezone: "Asia/Manila" });
  });

  it("turns an empty name or bio into null (clear it)", () => {
    expect(updateMeSchema.parse({ displayName: "  ", bio: "" })).toEqual({ displayName: null, bio: null });
    expect(updateMeSchema.parse({ bio: null })).toEqual({ bio: null });
  });

  it("trims text", () => {
    expect(updateMeSchema.parse({ displayName: "  Jehu  " })).toEqual({ displayName: "Jehu" });
  });

  it("enforces length limits", () => {
    expect(updateMeSchema.safeParse({ displayName: "x".repeat(61) }).success).toBe(false);
    expect(updateMeSchema.safeParse({ bio: "x".repeat(281) }).success).toBe(false);
    expect(updateMeSchema.safeParse({ bio: "x".repeat(280) }).success).toBe(true);
  });

  it("rejects unknown timezones", () => {
    const r = updateMeSchema.safeParse({ timezone: "Mars/Base" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["timezone"]);
  });

  it("rejects fields the client may not set", () => {
    for (const body of [{ id: "x" }, { welcomeSentAt: "2026-01-01" }, { avatarPath: "a.png" }, { bio: "hi", id: "x" }]) {
      expect(updateMeSchema.safeParse(body).success, JSON.stringify(body)).toBe(false);
    }
  });

  it("rejects an empty update and non-objects", () => {
    expect(updateMeSchema.safeParse({}).success).toBe(false);
    expect(updateMeSchema.safeParse(undefined).success).toBe(false);
    expect(updateMeSchema.safeParse("bio").success).toBe(false);
  });

  it("does not allow clearing the username", () => {
    expect(updateMeSchema.safeParse({ username: null }).success).toBe(false);
    expect(updateMeSchema.safeParse({ username: "" }).success).toBe(false);
  });
});

describe("theme and delete account", () => {
  it("accepts the three themes only", () => {
    expect(updateMeSchema.parse({ theme: "dark" })).toEqual({ theme: "dark" });
    expect(updateMeSchema.safeParse({ theme: "system" }).success).toBe(true);
    expect(updateMeSchema.safeParse({ theme: "blue" }).success).toBe(false);
  });

  it("needs the username typed to delete", () => {
    expect(deleteAccountSchema.parse({ confirm: "  ana " })).toEqual({ confirm: "ana" });
    expect(deleteAccountSchema.safeParse({ confirm: " " }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({}).success).toBe(false);
  });
});
