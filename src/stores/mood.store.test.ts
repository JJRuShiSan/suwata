import { beforeEach, describe, expect, it } from "vitest";
import { useMoodStore } from "./mood.store";

beforeEach(() => useMoodStore.setState({ month: null, selected: null, openedOn: null }));

describe("mood store", () => {
  it("opens on this month with no day picked", () => {
    useMoodStore.getState().open("2026-12-13");
    expect(useMoodStore.getState()).toMatchObject({ month: "2026-12", selected: null });
  });

  it("keeps the picked day the same day, and starts fresh on a later day", () => {
    const s = useMoodStore.getState;
    s().open("2026-12-13");
    s().select("2026-11-30");
    s().open("2026-12-13");
    expect(s()).toMatchObject({ month: "2026-11", selected: "2026-11-30" });
    s().open("2026-12-14");
    expect(s()).toMatchObject({ month: "2026-12", selected: null });
  });
});
