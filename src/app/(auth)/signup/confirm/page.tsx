import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AuthShell } from "@/components/auth/auth-shell";
import { CheckEmailPanel } from "@/components/auth/check-email-panel";
import { SIGNUP_EMAIL_COOKIE } from "@/lib/auth/signup-cookie";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage() {
  // Set by the sign-up action; missing if the page is opened later or on another device.
  const email = (await cookies()).get(SIGNUP_EMAIL_COOKIE)?.value;

  return (
    <AuthShell label="Check your email">
      <CheckEmailPanel email={email} />
    </AuthShell>
  );
}
