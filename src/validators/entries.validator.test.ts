import { describe, expect, it } from "vitest";
import { createEntrySchema, ENTRY_LIMITS, listEntriesQuerySchema, updateEntrySchema } from "./entries.validator";

const clientId = "2f1bb2c9-a553-414f-b56f-4dbd421ac783";

describe("createEntrySchema", () => {
  it("defaults the body and turns an empty title into null", () => {
    expect(createEntrySchema.parse({ clientId, title: "   " })).toEqual({ clientId, title: null, body: "" });
  });

  it("requires a UUID clientId and rejects unknown fields", () => {
    expect(createEntrySchema.safeParse({ clientId: "1" }).success).toBe(false);
    expect(createEntrySchema.safeParse({ clientId, visibility: "community" }).success).toBe(false);
    expect(createEntrySchema.safeParse({ clientId, userId: clientId }).success).toBe(false);
  });

  it("enforces the title and body limits", () => {
    expect(createEntrySchema.safeParse({ clientId, title: "x".repeat(ENTRY_LIMITS.titleMax + 1) }).success).toBe(false);
    expect(createEntrySchema.safeParse({ clientId, body: "x".repeat(ENTRY_LIMITS.bodyMax + 1) }).success).toBe(false);
  });
});

describe("updateEntrySchema", () => {
  it("accepts autosave and publish, but not an empty patch", () => {
    expect(updateEntrySchema.parse({ body: "Hi" })).toEqual({ body: "Hi" });
    expect(updateEntrySchema.parse({ status: "published" })).toEqual({ status: "published" });
    expect(updateEntrySchema.safeParse({}).success).toBe(false);
  });

  it("cannot unpublish or share yet", () => {
    expect(updateEntrySchema.safeParse({ status: "draft" }).success).toBe(false);
    expect(updateEntrySchema.safeParse({ visibility: "community" }).success).toBe(false);
  });
});

describe("listEntriesQuerySchema", () => {
  it("defaults and bounds the limit", () => {
    expect(listEntriesQuerySchema.parse({})).toEqual({ limit: 20, offset: 0 });
    expect(listEntriesQuerySchema.parse({ limit: "10", offset: "20" })).toEqual({ limit: 10, offset: 20 });
    expect(listEntriesQuerySchema.safeParse({ limit: "51" }).success).toBe(false);
    expect(listEntriesQuerySchema.safeParse({ offset: "-1" }).success).toBe(false);
    expect(listEntriesQuerySchema.parse({ date: "2026-12-13" }).date).toBe("2026-12-13");
    expect(listEntriesQuerySchema.safeParse({ date: "2026-02-30" }).success).toBe(false);
  });
});
