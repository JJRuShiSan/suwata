"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SIGNUP_EMAIL_COOKIE } from "@/lib/auth/signup-cookie";
import { getSiteOrigin } from "@/lib/site-url";
import { resolveSignInEmail } from "@/services/auth.service";
import { isUsernameTaken } from "@/services/users.service";
import { safeNextPath, signInSchema, signUpSchema } from "@/validators/auth.validator";

/**
 * Auth actions. This is the one place outside src/lib/supabase that calls the
 * Supabase SDK directly, because it has to set the auth cookies (README → Data Flow).
 */

export type SignInState = {
  /** Shown in the form's alert block. */
  error?: string;
  /** "unconfirmed" lets the form offer to resend the confirmation link. */
  reason?: "credentials" | "unconfirmed" | "rate-limited" | "network";
  /** Per-field messages. */
  fields?: { identifier?: string; password?: string };
};

const MESSAGES = {
  credentials: "That email, username or password doesn't match. Check them and try again.",
  unconfirmed: "Please confirm your email first. We sent a link when you signed up.",
  "rate-limited": "Too many tries. Wait a minute, then try again.",
  network: "We couldn't reach Suwata. Check your connection and try again.",
} as const;

const fail = (reason: keyof typeof MESSAGES): SignInState => ({ error: MESSAGES[reason], reason });

export async function signInWithPassword(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = signInSchema.safeParse({
    identifier: formData.get("identifier") ?? "",
    password: formData.get("password") ?? "",
  });

  if (!parsed.success) {
    const fields: NonNullable<SignInState["fields"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if ((key === "identifier" || key === "password") && !fields[key]) fields[key] = issue.message;
    }
    return { fields };
  }

  let failed: SignInState | undefined;
  try {
    // An unknown username gets the same message as a wrong password, so usernames can't be probed.
    const email = await resolveSignInEmail(parsed.data.identifier);
    if (!email) {
      failed = fail("credentials");
    } else {
      const supabase = await createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password: parsed.data.password });
      if (error) {
        failed =
          error.code === "email_not_confirmed"
            ? fail("unconfirmed")
            : error.code === "over_request_rate_limit" || error.status === 429
              ? fail("rate-limited")
              : fail("credentials");
      }
    }
  } catch {
    failed = fail("network");
  }

  if (failed) return failed;
  redirect(safeNextPath(formData.get("next")));
}

/** Shaped for useActionState so the form can show a pending state. */
export async function signInWithGoogle(_prev: null, formData: FormData): Promise<null> {
  const next = safeNextPath(formData.get("next"));
  const origin = await getSiteOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent(next)}` },
  });

  if (error || !data.url) redirect(`/login?error=google&next=${encodeURIComponent(next)}`);
  redirect(data.url);
}

export type ResendState = { sent: boolean };

/**
 * Re-sends the signup confirmation link. Always reports "sent" so it can't be used
 * to find out which emails or usernames exist.
 */
export async function resendConfirmation(_prev: ResendState, formData: FormData): Promise<ResendState> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  if (!identifier) return { sent: true };
  try {
    const email = await resolveSignInEmail(identifier);
    if (email) {
      const origin = await getSiteOrigin();
      const supabase = await createClient();
      await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${origin}/api/auth/callback?from=email&next=/home` },
      });
    }
  } catch {
    // Same answer either way; see above.
  }
  return { sent: true };
}

export type SignUpState = {
  error?: string;
  fields?: { email?: string; username?: string; password?: string };
};

const SIGNUP_MESSAGES = {
  "rate-limited": "Too many sign-ups from here. Wait a few minutes, then try again.",
  network: "We couldn't reach Suwata. Check your connection and try again.",
} as const;

export async function signUpWithPassword(_prev: SignUpState, formData: FormData): Promise<SignUpState> {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email") ?? "",
    username: formData.get("username") ?? "",
    password: formData.get("password") ?? "",
  });

  if (!parsed.success) {
    const fields: NonNullable<SignUpState["fields"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if ((key === "email" || key === "username" || key === "password") && !fields[key]) fields[key] = issue.message;
    }
    return { fields };
  }

  const { email, username, password } = parsed.data;
  const next = safeNextPath(formData.get("next"));
  const timezone = String(formData.get("timezone") ?? "").slice(0, 64);

  let failed: SignUpState | undefined;
  try {
    // Checked here so the member can fix it now. The trigger still guards a race.
    if (await isUsernameTaken(username)) {
      return { fields: { username: "That username is taken. Try another." } };
    }

    const origin = await getSiteOrigin();
    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username, timezone },
        emailRedirectTo: `${origin}/api/auth/callback?from=email&next=${encodeURIComponent(next)}`,
      },
    });

    if (error) {
      if (error.code === "weak_password") {
        failed = { fields: { password: "That password is too easy to guess. Try a longer one." } };
      } else if (error.code === "email_address_invalid") {
        failed = { fields: { email: "Enter a valid email address." } };
      } else if (error.status === 429 || error.code?.startsWith("over_")) {
        failed = { error: SIGNUP_MESSAGES["rate-limited"] };
      } else {
        failed = { error: SIGNUP_MESSAGES.network };
      }
    }
  } catch {
    failed = { error: SIGNUP_MESSAGES.network };
  }
  if (failed) return failed;

  // An address that already has an account gets the same screen, so emails can't be probed.
  const jar = await cookies();
  jar.set(SIGNUP_EMAIL_COOKIE, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/signup",
    maxAge: 60 * 60,
  });
  redirect("/signup/confirm");
}

export type SignupResendState = { sent: boolean; error?: string };

/** Resend from the check-your-email screen. The address comes from the cookie, not the form. */
export async function resendSignupEmail(): Promise<SignupResendState> {
  try {
    const email = (await cookies()).get(SIGNUP_EMAIL_COOKIE)?.value;
    if (email) {
      const origin = await getSiteOrigin();
      const supabase = await createClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${origin}/api/auth/callback?from=email&next=/home` },
      });
      if (error && (error.status === 429 || error.code?.startsWith("over_"))) {
        return { sent: false, error: "We just sent one. Wait a minute, then try again." };
      }
    }
  } catch {
    return { sent: false, error: SIGNUP_MESSAGES.network };
  }
  return { sent: true };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login?signedout=1");
}
