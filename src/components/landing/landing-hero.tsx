import Link from "next/link";
import { SuwataLogo } from "@/components/brand/suwata-logo";

const QUESTIONS = ["Had a blast?", "Had a bad day?", "Got something in mind?"] as const;

/** The brand name inside the headline, in the meaningful-accent lavender. */
function Brand() {
  return <span className="text-accent-strong">Suwata</span>;
}

/**
 * Landing hero, from the owner's mockup: three questions each answered "Suwata", a line
 * about what Suwata is, one button, and the logo with "Suwata" beneath it on the right
 * (above on phones and tablets). More sections come later.
 */
export function LandingHero({ startHref }: { startHref: string }) {
  return (
    <main id="main" tabIndex={-1} className="flex flex-1 items-center focus:outline-none">
      <div className="mx-auto flex w-full max-w-7xl flex-col-reverse items-start gap-10 px-6 py-16 md:px-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-tight font-bold text-pretty sm:text-5xl lg:text-6xl">
            <span className="block">
              {QUESTIONS[0]} <Brand />
            </span>{" "}
            <span className="block">
              {QUESTIONS[1]} <Brand />
            </span>{" "}
            <span className="block">or</span>{" "}
            <span className="block">
              {QUESTIONS[2]} <Brand />
            </span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink">
            The right space to write is here in <span className="font-semibold text-accent-strong">Suwata</span>, an
            online journaling platform.
          </p>
          {/* Aubergine, as in the mockup: the sign-in panel colours, with an edge in dark mode. */}
          <Link
            href={startHref}
            className={
              "mt-8 inline-flex h-12 items-center rounded-full border border-panel-edge bg-panel px-7 text-base font-semibold tracking-wide text-panel-ink uppercase " +
              "transition-transform duration-150 hover:underline hover:underline-offset-4 active:translate-y-px " +
              "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
            }
          >
            Start journaling
          </Link>
        </div>
        <div className="mb-2 flex shrink-0 flex-col items-center gap-2 lg:mb-0 lg:gap-4">
          <SuwataLogo large className="size-28 sm:size-36 lg:size-72 xl:size-80" />
          {/* The headline already says the name: this caption is for the eye only. */}
          <p aria-hidden="true" className="font-display text-2xl font-medium text-ink sm:text-3xl lg:text-4xl">
            Suwata
          </p>
        </div>
      </div>
    </main>
  );
}
