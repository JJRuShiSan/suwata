import type { ReactNode } from "react";
import { LandscapeMark } from "@/components/brand/landscape-mark";

/** A calm stand-in for a screen that isn't built yet, so the navbar never leads to a 404. */
export function ComingSoon({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[90rem] px-4 py-8 md:px-6 lg:px-10">
      <h1 className="font-display text-4xl font-semibold text-ink">{title}</h1>
      <div aria-hidden="true" className="mt-3 mb-8 h-[3px] w-full rounded-full bg-accent-line" />
      <div className="flex flex-col items-start gap-4 rounded-card border border-border bg-surface p-6 md:flex-row md:items-center md:gap-6">
        <LandscapeMark className="size-20" />
        <div>
          <p className="font-display text-xl text-ink">This page isn&rsquo;t ready yet.</p>
          <p className="mt-1 text-base text-ink-muted">Everything else is one click away in the bar above.</p>
          {children}
        </div>
      </div>
    </div>
  );
}
