import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/validators/auth.validator";

/**
 * PKCE return point for Google sign-in and email confirmation links (?from=email).
 * Exchanges the one-time code for a session cookie, then sends the member on.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  const failed = searchParams.get("from") === "email" ? "link" : "google";
  return NextResponse.redirect(new URL(`/login?error=${failed}`, origin));
}
