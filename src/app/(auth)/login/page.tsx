import type { Metadata } from "next";
import { SignInForm, type SignInNotice } from "@/components/auth/sign-in-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { safeNextPath } from "@/validators/auth.validator";

export const metadata: Metadata = { title: "Sign in" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function noticeFrom(params: Record<string, string | string[] | undefined>): SignInNotice | undefined {
  if (first(params.error) === "google") {
    return { kind: "error", text: "Google sign-in didn't finish. Try again, or sign in with your email and password." };
  }
  if (first(params.error) === "link") {
    return { kind: "error", text: "That confirmation link has expired or was already used. Sign in, and we'll offer to send a new one." };
  }
  if (first(params.confirmed) === "1") {
    return { kind: "info", text: "Your email is confirmed. Sign in to start writing." };
  }
  if (first(params.deleted) === "1") {
    return { kind: "info", text: "Your account and everything in it have been deleted. Take care." };
  }
  if (first(params.signedout) === "1") {
    return { kind: "info", text: "You've signed out. See you soon." };
  }
  return undefined;
}

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = safeNextPath(first(params.next));
  const notice = noticeFrom(params);

  return (
    <AuthShell label="Sign in">
      <SignInForm next={next} notice={notice} />
    </AuthShell>
  );
}
