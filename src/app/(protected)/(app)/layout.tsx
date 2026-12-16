import type { ReactNode } from "react";
import { AppNavbar } from "@/components/nav/app-navbar";
import { PageShell } from "@/components/nav/page-shell";
import { ThemeSync } from "@/components/theme/theme-sync";

/** Every signed-in screen: the navbar, then the page on the cream canvas. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <PageShell
      navbar={
        <>
          <ThemeSync />
          <AppNavbar />
        </>
      }
    >
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
    </PageShell>
  );
}
