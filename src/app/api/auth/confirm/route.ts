import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/validators/auth.validator";

/** Link types this route accepts. Password recovery will get its own flow. */
const ACCEPTED_TYPES: readonly EmailOtpType[] = ["email", "signup"];

/**
 * Email confirmation link (token-hash). Unlike /api/auth/callback, this works in any
 * browser or device, because nothing from the sign-up browser is needed.
 * The Supabase "Confirm signup" email template must link here (README → Setup).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"));

  if (tokenHash && type && ACCEPTED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  return NextResponse.redirect(new URL("/login?error=link", origin));
}
