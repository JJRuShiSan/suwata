"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { SpinnerIcon } from "@/components/icons";

const buttonBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control px-5 text-base font-semibold " +
  "transition-colors duration-150 active:translate-y-px disabled:cursor-wait ";

/**
 * A yes/no question in a modal (native <dialog>: focus stays inside, Escape cancels).
 * The safe choice comes first and has focus. The backdrop is solid Canvas: a dimmed
 * one would need an opacity colour (design system §10).
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = "Keep it",
  danger = false,
  pending = false,
  confirmDisabled = false,
  error,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  pending?: boolean;
  /** Keeps the confirm button off, e.g. until the member has typed a confirmation. */
  confirmDisabled?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      cancel.current?.focus();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={textId}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCancel();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-card border border-border-strong bg-surface p-6 text-ink backdrop:bg-canvas"
    >
      <h2 id={titleId} className="font-display text-2xl font-semibold text-balance">
        {title}
      </h2>
      <div id={textId} className="mt-2 text-base text-ink-muted">
        {children}
      </div>
      <div role="alert" aria-atomic="true">
        {error && <p className="mt-4 text-sm font-semibold text-danger">{error}</p>}
      </div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <button
          ref={cancel}
          type="button"
          onClick={onCancel}
          disabled={pending}
          className={buttonBase + "bg-accent text-on-accent hover:bg-accent-hover"}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={pending || confirmDisabled}
          aria-busy={pending || undefined}
          className={
            buttonBase +
            // Off until confirmed: drawn as an outline, so it plainly can't be pressed yet.
            (confirmDisabled && !pending
              ? "cursor-not-allowed border border-border-strong bg-surface text-ink-muted"
              : danger
                ? "bg-danger text-canvas hover:underline"
                : "bg-primary text-on-primary hover:bg-primary-hover")
          }
        >
          {pending && <SpinnerIcon className="size-4" />}
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
