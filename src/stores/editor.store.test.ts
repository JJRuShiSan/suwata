import { beforeEach, describe, expect, it } from "vitest";
import { selectDirty, useEditorStore } from "./editor.store";

const store = () => useEditorStore.getState();

describe("editor store", () => {
  beforeEach(() => store().reset());

  it("is dirty after an edit until that version is saved", () => {
    store().setBody("Hello");
    expect(selectDirty(store())).toBe(true);
    const { clientId, version } = store();
    store().setBody("Hello again"); // typed while saving
    store().markSaved(clientId, version, "entry-1");
    expect(store().entryId).toBe("entry-1");
    expect(selectDirty(store())).toBe(true);
    store().markSaved(clientId, store().version, "entry-1");
    expect(selectDirty(store())).toBe(false);
    expect(store().status).toBe("saved");
  });

  it("ignores a save that finishes after a new entry was started", () => {
    store().setTitle("Old");
    const old = store().clientId;
    store().reset();
    store().markSaved(old, 1, "old-entry");
    store().markError(old);
    expect(store()).toMatchObject({ entryId: null, status: "idle", version: 0 });
    expect(store().clientId).not.toBe(old);
  });
});

describe("editor store: opening an existing entry", () => {
  it("loads the entry clean, so nothing saves until it's edited", () => {
    useEditorStore.getState().load({ id: "e1", clientId: "c1", title: null, body: "Hello" });
    const s = useEditorStore.getState();
    expect(s).toMatchObject({ entryId: "e1", clientId: "c1", title: "", body: "Hello", status: "idle" });
    expect(selectDirty(s)).toBe(false);
  });
});
