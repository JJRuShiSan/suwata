"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { ErrorAlert } from "@/components/auth/form-parts";
import { SpinnerIcon } from "@/components/icons";
import { useDeleteEntry } from "@/hooks/use-entries";
import { useEditorStore } from "@/stores/editor.store";

const buttonBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control px-5 text-base font-semibold " +
  "transition-colors duration-150 active:translate-y-px disabled:cursor-wait ";

/**
 * Delete uses Danger and always asks first, in a modal (design system §9 → Journals).
 * The native <dialog> keeps focus inside it and closes on Escape.
 */
export function DeleteEntryButton({
  entryId,
  entryTitle,
  disabled,
}: {
  entryId: string;
  entryTitle: string | null;
  disabled?: boolean;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();
  const [error, setError] = useState<string | null>(null);
  const { mutateAsync: deleteEntry, isPending } = useDeleteEntry();

  async function confirm() {
    setError(null);
    try {
      await deleteEntry(entryId);
      // Nothing left to save: start a clean editor so leaving the page saves nothing.
      useEditorStore.getState().reset();
      dialog.current?.close();
      router.push("/journals");
    } catch {
      setError("We couldn't delete this entry. Check your connection and try again.");
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setError(null);
          dialog.current?.showModal();
          // The safe choice gets focus, whatever the browser would pick by default.
          keep.current?.focus();
        }}
        className={buttonBase + "border border-danger bg-surface text-danger hover:bg-canvas"}
      >
        Delete
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={textId}
        // Escape can't close it halfway through a delete.
        onCancel={(e) => isPending && e.preventDefault()}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-card border border-border-strong bg-surface p-6 text-ink backdrop:bg-canvas"
      >
        <h2 id={titleId} className="font-display text-2xl font-semibold">
          Delete this entry?
        </h2>
        <p id={textId} className="mt-2 text-base text-ink-muted">
          {entryTitle ? `“${entryTitle}”` : "This entry"} will be removed from your journal, Home and your streak.
          You can&rsquo;t undo this.
        </p>

        <div role="alert" aria-atomic="true">
          {error && (
            <div className="mt-4 -mb-2">
              <ErrorAlert>
                <p>{error}</p>
              </ErrorAlert>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          {/* The safe choice comes first. The backdrop is solid Canvas: a dimmed one
              would need an opacity colour (design system §10). */}
          <button
            ref={keep}
            type="button"
            onClick={() => dialog.current?.close()}
            disabled={isPending}
            className={buttonBase + "bg-accent text-on-accent hover:bg-accent-hover"}
          >
            Keep it
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={isPending}
            aria-busy={isPending || undefined}
            className={buttonBase + "bg-danger text-canvas"}
          >
            {isPending && <SpinnerIcon className="size-4" />}
            {isPending ? "Deleting…" : "Delete entry"}
          </button>
        </div>
      </dialog>
    </>
  );
}
