import type { Viewport } from "next";
import type { ReactNode } from "react";

/** The top of a phone screen on the auth pages is the cream story side, not the navbar. */
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF6EE" },
    { media: "(prefers-color-scheme: dark)", color: "#1B151E" },
  ],
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return children;
}
