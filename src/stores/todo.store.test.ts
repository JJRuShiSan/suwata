import { beforeEach, describe, expect, it } from "vitest";
import { useTodoStore } from "./todo.store";

beforeEach(() => useTodoStore.setState({ selectedId: null, focusId: null, offerId: null }));

describe("todo store", () => {
  it("opens a task, and closes it when chosen again", () => {
    useTodoStore.getState().toggle("a");
    expect(useTodoStore.getState().selectedId).toBe("a");
    useTodoStore.getState().toggle("b");
    expect(useTodoStore.getState().selectedId).toBe("b");
    useTodoStore.getState().toggle("b");
    expect(useTodoStore.getState().selectedId).toBeNull();
  });

  it("asks the opened task's name to take focus only when asked", () => {
    useTodoStore.getState().select("a", true);
    expect(useTodoStore.getState()).toMatchObject({ selectedId: "a", focusId: "a" });
    useTodoStore.getState().focused();
    expect(useTodoStore.getState().focusId).toBeNull();
    useTodoStore.getState().select("b");
    expect(useTodoStore.getState()).toMatchObject({ selectedId: "b", focusId: null });
  });
});
