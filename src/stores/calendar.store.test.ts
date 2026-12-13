import { beforeEach, describe, expect, it } from "vitest";
import { useCalendarStore } from "./calendar.store";

beforeEach(() => useCalendarStore.setState({ month: null, selected: null, openedOn: null }));

describe("calendar store", () => {
  it("shows the month of the day that's selected", () => {
    useCalendarStore.getState().select("2027-01-01");
    expect(useCalendarStore.getState()).toMatchObject({ selected: "2027-01-01", month: "2027-01" });
  });

  it("changes month without changing the selected day", () => {
    useCalendarStore.getState().select("2026-12-13");
    useCalendarStore.getState().showMonth("2027-02");
    expect(useCalendarStore.getState()).toMatchObject({ selected: "2026-12-13", month: "2027-02" });
  });

  it("starts on today, keeps the member's place the same day, and starts over on a later day", () => {
    const store = useCalendarStore.getState;
    store().open("2026-12-13");
    expect(store()).toMatchObject({ selected: "2026-12-13", month: "2026-12" });
    store().select("2026-11-02");
    store().open("2026-12-13");
    expect(store().selected).toBe("2026-11-02");
    store().open("2026-12-14");
    expect(store()).toMatchObject({ selected: "2026-12-14", month: "2026-12" });
  });
});
