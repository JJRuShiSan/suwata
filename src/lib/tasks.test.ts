import { describe, expect, it } from "vitest";
import { allSubtasksDone, formatDue, isOverdue, reminders, splitTasks, upcoming } from "./tasks";
import type { Task } from "@/types/tasks";

const today = "2026-12-13";
const task = (id: string, dueDate: string | null, done = false): Task => ({
  id,
  title: id,
  description: null,
  dueDate,
  done,
  subtasks: [],
});

describe("isOverdue", () => {
  it("is an open task whose due day has passed", () => {
    expect(isOverdue(task("a", "2026-12-12"), today)).toBe(true);
    expect(isOverdue(task("a", "2026-12-12", true), today)).toBe(false);
    expect(isOverdue(task("a", today), today)).toBe(false);
    expect(isOverdue(task("a", null), today)).toBe(false);
  });
});

describe("splitTasks", () => {
  it("keeps today, overdue and undated tasks in order, and later tasks soonest first", () => {
    const list = [task("a", null), task("b", "2026-12-20"), task("c", "2026-12-10"), task("d", "2026-12-14"), task("e", today)];
    const { today: now, later } = splitTasks(list, today);
    expect(now.map((t) => t.id)).toEqual(["a", "c", "e"]);
    expect(later.map((t) => t.id)).toEqual(["d", "b"]);
  });
});

describe("reminders and upcoming", () => {
  const list = [
    task("undated", null),
    task("today", today),
    task("overdue", "2026-12-01"),
    task("tomorrow", "2026-12-14"),
    task("week", "2026-12-20"),
    task("far", "2026-12-21"),
  ];

  it("reminds of dated tasks due today or earlier, oldest first", () => {
    expect(reminders(list, today).map((t) => t.id)).toEqual(["overdue", "today"]);
  });

  it("lists the next seven days, not today", () => {
    expect(upcoming(list, today).map((t) => t.id)).toEqual(["tomorrow", "week"]);
  });
});

describe("allSubtasksDone", () => {
  it("needs at least one sub-task, all done", () => {
    expect(allSubtasksDone({ subtasks: [] })).toBe(false);
    expect(allSubtasksDone({ subtasks: [{ id: "1", title: "x", done: true }, { id: "2", title: "y", done: false }] })).toBe(false);
    expect(allSubtasksDone({ subtasks: [{ id: "1", title: "x", done: true }] })).toBe(true);
  });
});

describe("formatDue", () => {
  it("uses words near today and a short date otherwise", () => {
    expect(formatDue(today, today)).toBe("Today");
    expect(formatDue("2026-12-14", today)).toBe("Tomorrow");
    expect(formatDue("2026-12-12", today)).toBe("Yesterday");
    expect(formatDue("2026-12-15", today)).toBe("Tue, Dec 15");
  });
});
