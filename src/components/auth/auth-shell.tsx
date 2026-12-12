import type { ReactNode } from "react";
import { LandscapeMark } from "@/components/brand/landscape-mark";

/**
 * The split screen shared by Sign In, Sign Up and Check your email:
 * the cream story side, then the dark panel that holds the form.
 */
export function AuthShell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-canvas lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(26rem,2fr)]">
      {/* Story side */}
      <section className="px-6 pt-8 pb-6 md:px-10 md:pt-12 md:pb-10 lg:flex lg:items-center lg:justify-center lg:px-12 lg:py-16">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:gap-8 lg:flex-col lg:items-start lg:gap-10 xl:flex-row xl:items-center xl:gap-14">
          <div className="flex items-center gap-4 md:contents">
            <LandscapeMark className="size-18 md:size-30 lg:size-50 xl:size-60" />
            <p className="font-display text-3xl font-semibold text-ink md:hidden">Suwata</p>
          </div>

          <div className="max-w-[30rem]">
            <p className="hidden font-display text-4xl font-semibold text-ink md:block lg:text-5xl">Suwata</p>
            <div aria-hidden="true" className="h-[3px] w-full rounded-full bg-accent-line md:mt-3" />
            <p className="mt-4 font-display text-lg text-ink-muted italic">Suwata is Bisaya for “write it.”</p>
            <p className="mt-3 text-base text-ink-muted lg:text-lg lg:leading-relaxed">
              {/* One flowing paragraph on phones; the hand-set line breaks from tablet up. */}
              <span className="md:block">A quiet place to write your day.</span>{" "}
              <span className="md:block">Everything you write starts private, just for you.</span>{" "}
              <span className="md:block">When you want company, share an entry</span>{" "}
              <span className="md:block">and read the kind reflections others leave.</span>
            </p>
          </div>
        </div>
      </section>

      {/* Form panel */}
      <section
        data-surface="nav"
        aria-label={label}
        className="flex flex-1 items-start justify-center rounded-t-panel border-t border-panel-edge bg-panel px-6 pt-8 pb-10 text-panel-ink md:px-10 md:py-12 lg:items-center lg:rounded-none lg:border-t-0 lg:border-l lg:px-12 lg:py-16"
      >
        {children}
      </section>
    </main>
  );
}
