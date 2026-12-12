import "server-only";
import { headers } from "next/headers";
import { getPublicEnv } from "@/lib/env";

/**
 * The site's own origin for auth redirects (e.g. Google sign-in).
 * NEXT_PUBLIC_SITE_URL when set; otherwise the host the request came in on,
 * so testing from a phone at http://192.168.x.x:3000 works too.
 */
export async function getSiteOrigin(): Promise<string> {
  const configured = getPublicEnv().NEXT_PUBLIC_SITE_URL;
  if (configured) return configured.replace(/\/$/, "");

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || /^\d/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
}
