import { create } from "zustand";

/**
 * UI-only state for the entry editor (README → State boundaries): the unsaved draft
 * and whether it has changed since the last save. Never holds API payloads.
 *
 * `version` goes up on every edit; the draft is saved when `savedVersion` catches up.
 */
export type SaveStatus = "idle" | "saving" | "saved" | "error";

type EditorState = {
  /** Generated once per new entry, so a retried create never makes a copy. */
  clientId: string;
  /** Set once the draft exists on the server. */
  entryId: string | null;
  title: string;
  body: string;
  version: number;
  savedVersion: number;
  status: SaveStatus;
  setTitle: (title: string) => void;
  setBody: (body: string) => void;
  markSaving: () => void;
  /** Ignored if the editor has since started another entry (`clientId` differs). */
  markSaved: (clientId: string, version: number, entryId: string) => void;
  markError: (clientId: string) => void;
  /** Start a fresh, empty entry. */
  reset: () => void;
};

const fresh = () => ({
  clientId: crypto.randomUUID(),
  entryId: null,
  title: "",
  body: "",
  version: 0,
  savedVersion: 0,
  status: "idle" as SaveStatus,
});

export const useEditorStore = create<EditorState>()((set) => ({
  ...fresh(),
  setTitle: (title) => set((s) => ({ title, version: s.version + 1 })),
  setBody: (body) => set((s) => ({ body, version: s.version + 1 })),
  markSaving: () => set({ status: "saving" }),
  markSaved: (clientId, version, entryId) =>
    set((s) =>
      s.clientId === clientId ? { entryId, savedVersion: Math.max(s.savedVersion, version), status: "saved" } : {},
    ),
  markError: (clientId) => set((s) => (s.clientId === clientId ? { status: "error" } : {})),
  reset: () => set(fresh()),
}));

/** True while there are edits the server hasn't stored yet. */
export const selectDirty = (s: EditorState) => s.version !== s.savedVersion;
