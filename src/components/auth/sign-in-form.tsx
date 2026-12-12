"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  resendConfirmation,
  signInWithGoogle,
  signInWithPassword,
  type SignInState,
} from "@/app/(auth)/actions";
import { AlertCircleIcon, CheckCircleIcon, EyeIcon, EyeOffIcon, SpinnerIcon } from "@/components/icons";
import { GoogleLogo } from "./google-logo";

export type SignInNotice = { kind: "error" | "info"; text: string };

type SignInFormProps = {
  /** Same-site path to return to after signing in (already sanitised by the page). */
  next: string;
  /** A message from the URL, e.g. ?error=google or ?confirmed=1. */
  notice?: SignInNotice;
};

const INITIAL: SignInState = {};

const fieldClass =
  "h-13 w-full rounded-control border border-field-border-on-panel bg-field-on-panel px-4 text-base text-field-ink " +
  "transition-[outline-color] duration-150 ease-[var(--ease-calm)] read-only:cursor-wait " +
  "aria-invalid:ring-2 aria-invalid:ring-danger-on-panel";

export function SignInForm({ next, notice }: SignInFormProps) {
  const [state, passwordAction, passwordPending] = useActionState(signInWithPassword, INITIAL);
  const [, googleAction, googlePending] = useActionState(signInWithGoogle, null);
  const [resendState, resendAction, resendPending] = useActionState(resendConfirmation, { sent: false });

  const [identifier, setIdentifier] = useState("");
  // UI bits that reset with every new server answer: tied to the `state` they belong to.
  const [cleared, setCleared] = useState<{ for: SignInState; fields: Set<string> }>({ for: INITIAL, fields: new Set() });
  const [reveal, setReveal] = useState<{ for: SignInState; on: boolean }>({ for: INITIAL, on: false });

  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const noticeRef = useRef<HTMLDivElement>(null);

  const pending = passwordPending || googlePending;
  const hiddenErrors = cleared.for === state ? cleared.fields : new Set<string>();
  const identifierError = hiddenErrors.has("identifier") ? undefined : state.fields?.identifier;
  const passwordError = hiddenErrors.has("password") ? undefined : state.fields?.password;
  const showPassword = reveal.for === state && reveal.on;
  const showNotice = notice && state === INITIAL;

  const clearError = (field: "identifier" | "password") =>
    setCleared((c) => ({ for: state, fields: new Set([...(c.for === state ? c.fields : []), field]) }));

  // After each answer, move focus to where the member needs to act.
  useEffect(() => {
    if (state.fields?.identifier) identifierRef.current?.focus();
    else if (state.fields?.password || state.reason === "credentials") passwordRef.current?.focus();
  }, [state]);

  // A notice present on load (e.g. Google failed) isn't announced reliably, so focus it once.
  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  return (
    <div className="w-full max-w-[25rem]">
      <h1 className="font-display text-3xl font-medium text-panel-ink">Sign in</h1>
      <div aria-hidden="true" className="mt-3 mb-8 h-[3px] w-full rounded-full bg-accent-line" />

      {showNotice && (
        <div
          ref={noticeRef}
          tabIndex={-1}
          role={notice.kind === "error" ? "alert" : "status"}
          className={
            notice.kind === "error"
              ? "mb-6 flex gap-2 rounded-control border-l-4 border-danger bg-canvas px-4 py-3 text-sm text-ink"
              : "mb-6 flex gap-2 rounded-control bg-accent px-4 py-3 text-sm text-on-accent"
          }
        >
          {notice.kind === "error" ? (
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-danger" />
          ) : (
            <CheckCircleIcon className="mt-0.5 size-4 shrink-0" />
          )}
          <p>{notice.text}</p>
        </div>
      )}

      {/* Always rendered so the live region exists before a message arrives. */}
      <div id="form-status" role="alert" aria-atomic="true">
        {state.error && (
          <div className="mb-6 flex gap-2 rounded-control border-l-4 border-danger bg-canvas px-4 py-3 text-sm text-ink">
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-danger" />
            <div>
              <p>{state.error}</p>
              {state.reason === "unconfirmed" &&
                (resendState.sent ? (
                  <p className="mt-1 font-semibold">Sent. Check your inbox (and spam folder).</p>
                ) : (
                  <form action={resendAction}>
                    <input type="hidden" name="identifier" value={identifier} />
                    <button
                      type="submit"
                      disabled={resendPending}
                      className="mt-1 inline-block py-1 font-semibold text-accent-strong underline underline-offset-4 disabled:cursor-wait"
                    >
                      {resendPending ? "Sending…" : "Send the link again"}
                    </button>
                  </form>
                ))}
            </div>
          </div>
        )}
      </div>

      <form action={passwordAction} noValidate className="space-y-5">
        <input type="hidden" name="next" value={next} />

        <div>
          <label htmlFor="identifier" className="mb-2 block text-sm font-semibold text-panel-ink">
            Email or username
          </label>
          <input
            ref={identifierRef}
            id="identifier"
            name="identifier"
            type="text"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              clearError("identifier");
            }}
            readOnly={pending}
            aria-invalid={identifierError ? true : undefined}
            aria-describedby={identifierError ? "identifier-error" : undefined}
            className={fieldClass}
          />
          {identifierError && <FieldError id="identifier-error" message={identifierError} />}
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-semibold text-panel-ink">
            Password
          </label>
          <div className="relative">
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              onChange={() => clearError("password")}
              readOnly={pending}
              aria-invalid={passwordError ? true : undefined}
              aria-describedby={
                passwordError ? "password-error" : state.reason === "credentials" ? "form-status" : undefined
              }
              className={`${fieldClass} pr-24`}
            />
            <button
              type="button"
              aria-controls="password"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setReveal({ for: state, on: !showPassword })}
              className="absolute top-1 right-1 inline-flex h-11 items-center gap-1.5 rounded-[0.5rem] px-3 text-sm font-semibold text-ink-muted hover:bg-black/5 focus-visible:outline-focus"
            >
              {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {passwordError && <FieldError id="password-error" message={passwordError} />}
        </div>

        <button
          type="submit"
          disabled={pending}
          aria-busy={passwordPending || undefined}
          className={
            "mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary text-base font-semibold text-on-primary " +
            "transition-colors duration-150 hover:bg-primary-hover active:translate-y-px " +
            (passwordPending ? "cursor-wait" : googlePending ? "opacity-60" : "")
          }
        >
          {passwordPending && <SpinnerIcon className="size-4" />}
          {passwordPending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="my-6 flex items-center gap-4 text-sm text-panel-ink-muted">
        <span aria-hidden="true" className="h-0.5 flex-1 rounded-full bg-accent-line" />
        or
        <span aria-hidden="true" className="h-0.5 flex-1 rounded-full bg-accent-line" />
      </div>

      <form action={googleAction}>
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          disabled={pending}
          aria-busy={googlePending || undefined}
          className={
            "inline-flex h-12 w-full items-center justify-center gap-3 rounded-control border border-google-border bg-google text-base font-semibold text-google-ink " +
            "transition-colors duration-150 hover:bg-google-hover active:translate-y-px " +
            (googlePending ? "cursor-wait" : passwordPending ? "opacity-60" : "")
          }
        >
          {googlePending ? <SpinnerIcon className="size-5" /> : <GoogleLogo className="size-5" />}
          {googlePending ? "Opening Google…" : "Continue with Google"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-panel-ink-muted">
        New to Suwata?{" "}
        <Link
          href={next === "/home" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`}
          className="inline-block py-2 font-semibold text-link-on-panel underline decoration-1 underline-offset-4 hover:decoration-2"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="mt-2 flex gap-1.5 text-sm text-danger-on-panel">
      <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}
