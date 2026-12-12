import type { ReactNode, Ref } from "react";
import { AlertCircleIcon } from "@/components/icons";

/** Pieces shared by the Sign In and Sign Up panels, so the two stay identical. */

export const fieldClass =
  "h-13 w-full rounded-control border border-field-border-on-panel bg-field-on-panel px-4 text-base text-field-ink " +
  "transition-[outline-color] duration-150 ease-[var(--ease-calm)] read-only:cursor-wait " +
  "aria-invalid:ring-2 aria-invalid:ring-danger-on-panel";

export const labelClass = "mb-2 block text-sm font-semibold text-panel-ink";

export const primaryButtonClass =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary text-base font-semibold text-on-primary " +
  "transition-colors duration-150 hover:bg-primary-hover active:translate-y-px ";

export const secondaryButtonClass =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-accent text-base font-semibold text-on-accent " +
  "transition-colors duration-150 hover:bg-accent-hover active:translate-y-px ";

export const googleButtonClass =
  "inline-flex h-12 w-full items-center justify-center gap-3 rounded-control border border-google-border bg-google text-base font-semibold text-google-ink " +
  "transition-colors duration-150 hover:bg-google-hover active:translate-y-px ";

export const panelLinkClass =
  "inline-block py-2 font-semibold text-link-on-panel underline decoration-1 underline-offset-4 hover:decoration-2";

export const revealButtonClass =
  "absolute top-1 right-1 inline-flex h-11 items-center gap-1.5 rounded-[0.5rem] px-3 text-sm font-semibold text-ink-muted hover:bg-accent hover:text-on-accent";

export function PanelHeading({
  children,
  headingRef,
}: {
  children: ReactNode;
  /** For pages that move focus to the heading on arrival. */
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <>
      <h1
        ref={headingRef}
        tabIndex={headingRef ? -1 : undefined}
        className="font-display text-3xl font-medium text-panel-ink focus:outline-none"
      >
        {children}
      </h1>
      <div aria-hidden="true" className="mt-3 mb-8 h-[3px] w-full rounded-full bg-accent-line" />
    </>
  );
}

export function ErrorAlert({ children }: { children: ReactNode }) {
  return (
    <div className="mb-6 flex gap-2 rounded-control border-l-4 border-danger bg-canvas px-4 py-3 text-sm text-ink">
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-danger" />
      <div>{children}</div>
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="mt-2 flex gap-1.5 text-sm text-danger-on-panel">
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}

export function OrDivider() {
  return (
    <div className="my-6 flex items-center gap-4 text-sm text-panel-ink-muted">
      <span aria-hidden="true" className="h-0.5 flex-1 rounded-full bg-accent-line" />
      or
      <span aria-hidden="true" className="h-0.5 flex-1 rounded-full bg-accent-line" />
    </div>
  );
}
