import { describe, expect, it } from "vitest";
import { withCreatedTask, withoutTask, withTaskChanges } from "./use-tasks";
import type { Task } from "@/types/tasks";

const list: Task[] = [
  {
    id: "t1",
    title: "Pack",
    description: null,
    dueDate: "2026-12-13",
    done: false,
    subtasks: [{ id: "s1", title: "Socks", done: false }],
  },
  { id: "t2", title: "Call mum", description: "After lunch", dueDate: null, done: false, subtasks: [] },
];

describe("withCreatedTask", () => {
  it("adds a task or a sub-task once, at the end", () => {
    const task = { id: "t3", parentId: null, title: "Read", description: null, dueDate: null, done: false };
    expect(withCreatedTask(list, task).at(-1)).toEqual({
      id: "t3",
      title: "Read",
      description: null,
      dueDate: null,
      done: false,
      subtasks: [],
    });
    expect(withCreatedTask(withCreatedTask(list, task), task)).toHaveLength(3);

    const sub = { id: "s2", parentId: "t1", title: "Charger", description: null, dueDate: null, done: false };
    const once = withCreatedTask(withCreatedTask(list, sub), sub);
    expect(once[0].subtasks.map((s) => s.id)).toEqual(["s1", "s2"]);
  });
});

describe("withTaskChanges", () => {
  it("changes a task, or a sub-task's name and tick", () => {
    expect(withTaskChanges(list, "t2", { done: true, description: "  " })[1]).toMatchObject({ done: true, description: null });
    expect(withTaskChanges(list, "s1", { done: true })[0].subtasks[0]).toEqual({ id: "s1", title: "Socks", done: true });
    expect(withTaskChanges(list, "t1", { dueDate: null })[0].dueDate).toBeNull();
  });
});

describe("withoutTask", () => {
  it("removes a task with its sub-tasks, or one sub-task", () => {
    expect(withoutTask(list, "t1").map((t) => t.id)).toEqual(["t2"]);
    expect(withoutTask(list, "s1")[0].subtasks).toEqual([]);
  });
});
