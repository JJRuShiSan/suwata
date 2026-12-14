import { describe, expect, it } from "vitest";
import { createTaskSchema, updateTaskSchema } from "./tasks.validator";

const clientId = "6f1d3c2e-8a4b-4c5d-9e6f-7a8b9c0d1e2f";
const parentId = "1b2c3d4e-5f60-4718-8a9b-0c1d2e3f4a5b";

describe("createTaskSchema", () => {
  it("accepts a task, trimmed, with an optional due date", () => {
    expect(createTaskSchema.parse({ clientId, title: "  Water the plants ", dueDate: "2026-12-13" })).toEqual({
      clientId,
      title: "Water the plants",
      dueDate: "2026-12-13",
    });
    expect(createTaskSchema.safeParse({ clientId, title: "x", dueDate: null }).success).toBe(true);
  });

  it("refuses an empty name, a bad date, extra fields and a dated sub-task", () => {
    expect(createTaskSchema.safeParse({ clientId, title: "   " }).success).toBe(false);
    expect(createTaskSchema.safeParse({ clientId, title: "x", dueDate: "2026-02-30" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ clientId, title: "x", userId: clientId }).success).toBe(false);
    expect(createTaskSchema.safeParse({ clientId, title: "x", parentId, dueDate: "2026-12-13" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ clientId, title: "x", parentId }).success).toBe(true);
  });
});

describe("updateTaskSchema", () => {
  it("treats an empty description as none and needs something to change", () => {
    expect(updateTaskSchema.parse({ description: "   " })).toEqual({ description: null });
    expect(updateTaskSchema.parse({ done: true })).toEqual({ done: true });
    expect(updateTaskSchema.parse({ dueDate: null })).toEqual({ dueDate: null });
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
    expect(updateTaskSchema.safeParse({ description: "x".repeat(2001) }).success).toBe(false);
  });
});
