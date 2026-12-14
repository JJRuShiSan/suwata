import type { ReactNode } from "react";

/** Shared look for the Profile settings groups (design system §6 forms and buttons). */
export const inputClass =
  "w-full rounded-control border border-border-strong bg-surface px-3 text-base text-ink placeholder:text-ink-subtle " +
  "aria-invalid:border-danger focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus";
export const labelClass = "block text-base font-semibold text-ink";
export const hintClass = "mt-1 text-sm text-ink-muted";
const focus = "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus";
export const primaryButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 text-base font-semibold text-on-primary " +
  "transition-colors duration-150 hover:bg-primary-hover active:translate-y-px disabled:cursor-wait " +
  focus;
export const accentButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control bg-accent px-4 text-base font-semibold text-on-accent " +
  "transition-colors duration-150 hover:bg-accent-hover active:translate-y-px disabled:cursor-wait " +
  focus;
export const dangerButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control bg-danger px-4 text-base font-semibold text-canvas " +
  "transition-colors duration-150 hover:underline active:translate-y-px " +
  focus;

/**
 * One setting as its own card: an icon, its name and a short line on the left, its
 * control on the right (below on a phone). Bigger settings put a form under the header.
 */
export function SettingCard({
  icon,
  title,
  titleId,
  about,
  control,
  children,
  danger = false,
}: {
  icon: ReactNode;
  title: string;
  titleId?: string;
  about?: ReactNode;
  control?: ReactNode;
  children?: ReactNode;
  danger?: boolean;
}) {
  return (
    <div className="rounded-card border border-border bg-surface">
      <div className="flex flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:gap-8 md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <span
            aria-hidden="true"
            className={
              "flex size-12 shrink-0 items-center justify-center [&>svg]:size-6 " +
              (danger ? "text-danger" : "text-ink-muted")
            }
          >
            {icon}
          </span>
          <div className="min-w-0">
            <h3 id={titleId} className="font-display text-xl font-semibold text-ink">
              {title}
            </h3>
            {about && <p className="text-sm text-ink-muted">{about}</p>}
          </div>
        </div>
        {control && <div className="min-w-0 pl-16 md:max-w-[60%] md:shrink-0 md:pl-0">{control}</div>}
      </div>
      {children && <div className="border-t border-border px-5 py-5 md:px-6">{children}</div>}
    </div>
  );
}

/** A titled group of setting cards: "Profile settings", "General settings". */
export function SettingsGroup({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-14">
      <h2 id={id} className="font-display text-3xl font-semibold text-ink md:text-4xl">
        {title}
      </h2>
      <div className="mt-4 flex flex-col gap-3">{children}</div>
    </section>
  );
}

export function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm font-semibold text-danger">
      {message}
    </p>
  );
}
