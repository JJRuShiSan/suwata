"use client";

import { useCallback, useEffect, useRef } from "react";
import { useEditorStore } from "@/stores/editor.store";
import { useCreateEntry, useUpdateEntry } from "./use-entries";

const SAVE_DELAY_MS = 1500;
const RETRY_DELAY_MS = 5000;

/**
 * Saves the editor draft a moment after the member stops typing (README → Data Flow).
 * The first save creates the draft; later ones update it. Saves never overlap, and a
 * failed save is retried. `flush()` saves now and resolves once nothing is pending.
 */
export function useAutosave() {
  const { mutateAsync: createEntry } = useCreateEntry();
  const { mutateAsync: updateEntry } = useUpdateEntry();
  const version = useEditorStore((s) => s.version);
  const status = useEditorStore((s) => s.status);
  const inFlight = useRef<Promise<void> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const saveOnce = useCallback(async () => {
    const s = useEditorStore.getState();
    if (s.version === s.savedVersion) return;

    // Nothing written yet: there is nothing worth keeping, so don't create a draft.
    if (!s.entryId && s.title.trim() === "" && s.body.trim() === "") return;

    const saving = s.version;
    s.markSaving();
    try {
      const entry = s.entryId
        ? await updateEntry({ id: s.entryId, title: s.title, body: s.body })
        : await createEntry({ clientId: s.clientId, title: s.title, body: s.body });
      useEditorStore.getState().markSaved(s.clientId, saving, entry.id);
    } catch (err) {
      useEditorStore.getState().markError(s.clientId);
      throw err;
    }
  }, [createEntry, updateEntry]);

  /** Save the latest draft now. Rejects if the server can't be reached. */
  const flush = useCallback(async (): Promise<void> => {
    clearTimeout(timer.current);
    // Wait for any save already running, then save whatever changed meanwhile.
    while (inFlight.current) await inFlight.current.catch(() => {});
    const run = saveOnce();
    inFlight.current = run.finally(() => {
      inFlight.current = null;
    });
    await run;
  }, [saveOnce]);

  // Debounced save after each edit.
  useEffect(() => {
    if (version === 0) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush().catch(() => {}), SAVE_DELAY_MS);
    return () => clearTimeout(timer.current);
  }, [version, flush]);

  // A failed save is retried until it goes through.
  useEffect(() => {
    if (status !== "error") return;
    const retry = setTimeout(() => void flush().catch(() => {}), RETRY_DELAY_MS);
    return () => clearTimeout(retry);
  }, [status, flush]);

  // Leaving the page (navbar, back button) saves what's pending rather than dropping it.
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);
  useEffect(() => () => void flushRef.current().catch(() => {}), []);

  return { flush };
}
