import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import { Providers } from "./providers";

/*
 * Fonts are self-hosted from @fontsource-variable (Latin subset), so builds never
 * depend on reaching Google Fonts and no visitor request goes to Google.
 */

/** Headings, wordmark, quotes and the editor (20px and up). */
const garamond = localFont({
  src: [
    { path: "../../node_modules/@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-normal.woff2", style: "normal", weight: "400 800" },
    { path: "../../node_modules/@fontsource-variable/eb-garamond/files/eb-garamond-latin-wght-italic.woff2", style: "italic", weight: "400 800" },
  ],
  variable: "--font-garamond",
  display: "swap",
  fallback: ["Iowan Old Style", "Georgia", "serif"],
});

/** UI and body text (weight + optical size axes); more legible than Garamond at small sizes. */
const sourceSerif = localFont({
  src: [
    { path: "../../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-normal.woff2", style: "normal", weight: "200 900" },
    { path: "../../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-italic.woff2", style: "italic", weight: "200 900" },
  ],
  variable: "--font-source-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const metadata: Metadata = {
  title: { default: "Suwata", template: "%s · Suwata" },
  description: "Write it. A calm journal that starts private, with sharing only when you choose.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#3A2140" },
    { media: "(prefers-color-scheme: dark)", color: "#120D15" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The boot script may set data-theme before React loads, hence suppressHydrationWarning.
    <html lang="en" className={`${garamond.variable} ${sourceSerif.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
