import type { Metadata } from "next";
import { LandingHero } from "@/components/landing/landing-hero";
import { AppNavbar } from "@/components/nav/app-navbar";
import { GuestNavbar } from "@/components/nav/guest-navbar";
import { PageShell } from "@/components/nav/page-shell";
import { ThemeSync } from "@/components/theme/theme-sync";
import { getOptionalUser } from "@/lib/api/auth";

/**
 * The landing page: the first page every visitor sees, and where the navbar logo leads.
 * Open to everyone. Members get their usual navbar and "Start journaling" leads Home;
 * guests get a navbar with Sign up / Sign in, and the button leads to sign-up.
 */
export const metadata: Metadata = {
  title: { absolute: "Suwata · An online journaling platform" },
};

export default async function LandingPage() {
  const user = await getOptionalUser();
  return (
    <PageShell
      navbar={
        user ? (
          <>
            <ThemeSync />
            <AppNavbar />
          </>
        ) : (
          <GuestNavbar />
        )
      }
    >
      <LandingHero startHref={user ? "/home" : "/signup"} />
    </PageShell>
  );
}
