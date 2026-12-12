import type { Metadata, Viewport } from "next";
import { SignInForm, type SignInNotice } from "@/components/auth/sign-in-form";
import { LandscapeMark } from "@/components/brand/landscape-mark";
import { safeNextPath } from "@/validators/auth.validator";

export const metadata: Metadata = { title: "Sign in" };

/** The top of a phone screen here is the cream story side, not the navbar. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF6EE" },
    { media: "(prefers-color-scheme: dark)", color: "#1B151E" },
  ],
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function noticeFrom(params: Record<string, string | string[] | undefined>): SignInNotice | undefined {
  if (first(params.error) === "google") {
    return { kind: "error", text: "Google sign-in didn't finish. Try again, or sign in with your email and password." };
  }
  if (first(params.confirmed) === "1") {
    return { kind: "info", text: "Your email is confirmed. Sign in to start writing." };
  }
  if (first(params.signedout) === "1") {
    return { kind: "info", text: "You've signed out. See you soon." };
  }
  return undefined;
}

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNextPath(first(params.next));
  const notice = noticeFrom(params);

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
              <span className="block">A quiet place to write your day.</span>
              <span className="block">Everything you write starts private, just for you.</span>
              <span className="block">When you want company, share an entry</span>
              <span className="block">and read the kind reflections others leave.</span>
            </p>
          </div>
        </div>
      </section>

      {/* Sign-in panel */}
      <section
        data-surface="nav"
        aria-label="Sign in"
        className="flex flex-1 items-start justify-center rounded-t-panel border-t border-panel-edge bg-panel px-6 pt-8 pb-10 text-panel-ink md:px-10 md:py-12 lg:items-center lg:rounded-none lg:border-t-0 lg:border-l lg:px-12 lg:py-16"
      >
        <SignInForm next={next} notice={notice} />
      </section>
    </main>
  );
}
