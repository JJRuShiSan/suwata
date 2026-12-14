import type { ReactNode } from "react";
import { AppNavbar } from "@/components/nav/app-navbar";
import { ThemeSync } from "@/components/theme/theme-sync";

/** Every signed-in screen: the navbar, then the page on the cream canvas. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only rounded-control bg-surface px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>
      <ThemeSync />
      <AppNavbar />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
