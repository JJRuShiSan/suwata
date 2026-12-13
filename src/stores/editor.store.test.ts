import { beforeEach, describe, expect, it } from "vitest";
import { nextSave, selectDirty, useEditorStore } from "./editor.store";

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
    useEditorStore.getState().load({ id: "e1", clientId: "c1", title: null, body: "Hello", status: "draft" });
    const s = useEditorStore.getState();
    expect(s).toMatchObject({ entryId: "e1", clientId: "c1", title: "", body: "Hello", status: "idle" });
    expect(selectDirty(s)).toBe(false);
  });
});

describe("editor store: what the next autosave does", () => {
  const edit = (text: string) => useEditorStore.getState().setBody(text);

  it("creates a new entry only once something is written", () => {
    useEditorStore.getState().reset();
    useEditorStore.getState().setTitle("  ");
    expect(nextSave(useEditorStore.getState())).toBe("skip");
    edit("Hello");
    expect(nextSave(useEditorStore.getState())).toBe("create");
  });

  it("updates an existing entry once it's edited, and not before", () => {
    useEditorStore.getState().load({ id: "e1", clientId: "c1", title: "T", body: "Hello", status: "draft" });
    expect(nextSave(useEditorStore.getState())).toBe("skip");
    edit("Hello again");
    expect(nextSave(useEditorStore.getState())).toBe("update");
  });

  it("saves nothing after a delete, even with an edit pending or a save landing late", () => {
    useEditorStore.getState().load({ id: "e1", clientId: "c1", title: "T", body: "Hello", status: "draft" });
    edit("unsaved edit");
    // DeleteEntryButton resets the store before leaving the page.
    useEditorStore.getState().reset();
    useEditorStore.getState().markSaved("c1", 1, "e1");
    const s = useEditorStore.getState();
    expect(s.entryId).toBeNull();
    expect(nextSave(s)).toBe("skip");
  });

  it("holds back a published entry that was emptied, and a draft can be emptied", () => {
    useEditorStore.getState().load({ id: "e1", clientId: "c1", title: "T", body: "Hello", status: "published" });
    edit("   ");
    expect(nextSave(useEditorStore.getState())).toBe("skip");
    edit("Back");
    expect(nextSave(useEditorStore.getState())).toBe("update");

    useEditorStore.getState().load({ id: "e2", clientId: "c2", title: "T", body: "Hello", status: "draft" });
    edit("");
    expect(nextSave(useEditorStore.getState())).toBe("update");
  });
});
