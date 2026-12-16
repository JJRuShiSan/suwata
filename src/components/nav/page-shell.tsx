import type { ReactNode } from "react";

/**
 * The frame of every page with the top navbar: a skip link, the navbar, then the page.
 * The page itself provides <main id="main">.
 */
export function PageShell({ navbar, children }: { navbar: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <a
        href="#main"
        className="sr-only rounded-control bg-surface px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>
      {navbar}
      {children}
    </div>
  );
}
