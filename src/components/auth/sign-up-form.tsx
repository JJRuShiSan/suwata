"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { signInWithGoogle, signUpWithPassword, type SignUpState } from "@/app/(auth)/actions";
import { EyeIcon, EyeOffIcon, SpinnerIcon } from "@/components/icons";
import { PASSWORD_MIN } from "@/validators/auth.validator";
import { PROFILE_LIMITS } from "@/validators/users.validator";
import {
  ErrorAlert,
  FieldError,
  OrDivider,
  PanelHeading,
  fieldClass,
  googleButtonClass,
  labelClass,
  panelLinkClass,
  primaryButtonClass,
  revealButtonClass,
} from "./form-parts";
import { GoogleLogo } from "./google-logo";

type Field = "email" | "username" | "password";

const INITIAL: SignUpState = {};

const hintClass = "mt-2 text-sm text-panel-ink-muted";

export function SignUpForm({ next }: { next: string }) {
  const [state, signUpAction, signUpPending] = useActionState(signUpWithPassword, INITIAL);
  const [, googleAction, googlePending] = useActionState(signInWithGoogle, null);

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [timezone, setTimezone] = useState("");
  // Errors hidden once the member edits that field; reset with every new server answer.
  const [cleared, setCleared] = useState<{ for: SignUpState; fields: Set<Field> }>({ for: INITIAL, fields: new Set() });
  const [reveal, setReveal] = useState<{ for: SignUpState; on: boolean }>({ for: INITIAL, on: false });

  const refs = {
    email: useRef<HTMLInputElement>(null),
    username: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
  };

  const pending = signUpPending || googlePending;
  const hidden = cleared.for === state ? cleared.fields : new Set<Field>();
  const errorFor = (field: Field) => (hidden.has(field) ? undefined : state.fields?.[field]);
  const showPassword = reveal.for === state && reveal.on;

  const clearError = (field: Field) =>
    setCleared((c) => ({ for: state, fields: new Set([...(c.for === state ? c.fields : []), field]) }));

  // The browser knows the member's time zone; the profile starts with it.
  useEffect(() => {
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");
  }, []);

  // After each answer, move focus to the first field that needs fixing.
  useEffect(() => {
    const first = (["email", "username", "password"] as const).find((f) => state.fields?.[f]);
    if (first) refs[first].current?.focus();
    // refs are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // A field shows its error in place of its hint, never both.
  const describedBy = (field: Field, hint?: string) => (errorFor(field) ? `${field}-error` : hint);

  return (
    <div className="w-full max-w-[25rem]">
      <PanelHeading>Create your account</PanelHeading>

      {/* Always rendered so the live region exists before a message arrives. */}
      <div id="form-status" role="alert" aria-atomic="true">
        {state.error && (
          <ErrorAlert>
            <p>{state.error}</p>
          </ErrorAlert>
        )}
      </div>

      <form action={signUpAction} noValidate className="space-y-5">
        <input type="hidden" name="next" value={next} />
        <input type="hidden" name="timezone" value={timezone} />

        <div>
          <label htmlFor="email" className={labelClass}>
            Email address
          </label>
          <input
            ref={refs.email}
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError("email");
            }}
            readOnly={pending}
            aria-invalid={errorFor("email") ? true : undefined}
            aria-describedby={describedBy("email")}
            className={fieldClass}
          />
          {errorFor("email") && <FieldError id="email-error" message={errorFor("email")!} />}
        </div>

        <div>
          <label htmlFor="username" className={labelClass}>
            Username
          </label>
          <input
            ref={refs.username}
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            maxLength={PROFILE_LIMITS.usernameMax}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              clearError("username");
            }}
            readOnly={pending}
            aria-invalid={errorFor("username") ? true : undefined}
            aria-describedby={describedBy("username", "username-hint")}
            className={fieldClass}
          />
          {errorFor("username") ? (
            <FieldError id="username-error" message={errorFor("username")!} />
          ) : (
            <p id="username-hint" className={hintClass}>
              {PROFILE_LIMITS.usernameMin}–{PROFILE_LIMITS.usernameMax} letters, numbers or underscores. You can also
              use it to sign in.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <div className="relative">
            <input
              ref={refs.password}
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              onChange={() => clearError("password")}
              readOnly={pending}
              aria-invalid={errorFor("password") ? true : undefined}
              aria-describedby={describedBy("password", "password-hint")}
              className={`${fieldClass} pr-24`}
            />
            <button
              type="button"
              aria-controls="password"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setReveal({ for: state, on: !showPassword })}
              className={revealButtonClass}
            >
              {showPassword ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {errorFor("password") ? (
            <FieldError id="password-error" message={errorFor("password")!} />
          ) : (
            <p id="password-hint" className={hintClass}>
              At least {PASSWORD_MIN} characters.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={pending}
          aria-busy={signUpPending || undefined}
          className={"mt-2 " + primaryButtonClass + (signUpPending ? "cursor-wait" : googlePending ? "opacity-60" : "")}
        >
          {signUpPending && <SpinnerIcon className="size-4" />}
          {signUpPending ? "Creating your account…" : "Create account"}
        </button>
      </form>

      <OrDivider />

      <form action={googleAction}>
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          disabled={pending}
          aria-busy={googlePending || undefined}
          className={googleButtonClass + (googlePending ? "cursor-wait" : signUpPending ? "opacity-60" : "")}
        >
          {googlePending ? <SpinnerIcon className="size-5" /> : <GoogleLogo className="size-5" />}
          {googlePending ? "Opening Google…" : "Continue with Google"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-panel-ink-muted">
        Already have an account?{" "}
        <Link href={next === "/home" ? "/login" : `/login?next=${encodeURIComponent(next)}`} className={panelLinkClass}>
          Sign in
        </Link>
      </p>
    </div>
  );
}
