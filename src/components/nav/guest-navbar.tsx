import Link from "next/link";
import { LandscapeMark } from "@/components/brand/landscape-mark";

const link =
  "inline-flex h-11 items-center rounded-full px-3 text-base sm:px-4 font-semibold transition-colors duration-150 ease-[var(--ease-calm)] " +
  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus-on-nav ";

/**
 * The same dark top bar as the signed-in screens, for visitors who aren't signed in:
 * the logo, then Sign up and Sign in (Dusty Rose, as on the sign-in page).
 */
export function GuestNavbar() {
  return (
    <header data-surface="nav" className="sticky top-0 z-40 bg-nav text-nav-ink">
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-4 md:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 rounded-control py-1 pr-2">
          <LandscapeMark className="size-9" />
          <span className="font-display text-2xl font-semibold max-[359px]:sr-only">Suwata</span>
        </Link>
        <nav aria-label="Account" className="ml-auto flex items-center gap-1 sm:gap-2">
          <Link href="/signup" className={link + "text-nav-ink-muted hover:text-nav-ink"}>
            Sign up
          </Link>
          <Link href="/login" className={link + "bg-primary text-on-primary hover:bg-primary-hover"}>
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}
