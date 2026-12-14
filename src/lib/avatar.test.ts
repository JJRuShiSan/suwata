import { describe, expect, it } from "vitest";
import { avatarPath, avatarUrl, sniffImageType } from "./avatar";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

describe("sniffImageType", () => {
  it("knows JPEG, PNG and WebP by their first bytes", () => {
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffImageType(bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50))).toBe("image/webp");
  });

  it("refuses anything else, whatever its name says", () => {
    expect(sniffImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImageType(bytes(0x47, 0x49, 0x46, 0x38))).toBeNull(); // GIF
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe("avatarPath", () => {
  it("puts each photo in the member's own folder under a new name", () => {
    expect(avatarPath("u-1", "image/png", 42)).toBe("u-1/avatar-42.png");
    expect(avatarPath("u-1", "image/jpeg", 43)).toBe("u-1/avatar-43.jpg");
    expect(avatarUrl("u-1/avatar-42.png")).toBe("/api/users/me/avatar?v=u-1%2Favatar-42.png");
  });
});
