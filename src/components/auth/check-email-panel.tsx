"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { resendSignupEmail, type SignupResendState } from "@/app/(auth)/actions";
import { CheckCircleIcon, SpinnerIcon } from "@/components/icons";
import { ErrorAlert, PanelHeading, panelLinkClass, secondaryButtonClass } from "./form-parts";

const INITIAL: SignupResendState = { sent: false };

/** The panel shown after signing up: where the link went, and what to do if it doesn't arrive. */
export function CheckEmailPanel({ email }: { email?: string }) {
  const [resendState, resendAction, resendPending] = useActionState(resendSignupEmail, INITIAL);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Arriving here after submitting the form is a page change; announce it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="w-full max-w-[25rem]">
      <PanelHeading headingRef={headingRef}>Check your email</PanelHeading>

      <p className="text-base text-panel-ink">
        We sent a confirmation link to{" "}
        {email ? (
          <strong className="font-semibold [overflow-wrap:anywhere]">{email}</strong>
        ) : (
          "the address you signed up with"
        )}
        .
      </p>
      <p className="mt-3 text-base text-panel-ink-muted">
        Open it to confirm your account, and you&rsquo;ll go straight to your journal. The link works once.
      </p>

      <div aria-hidden="true" className="mt-8 mb-6 h-0.5 rounded-full bg-accent-line" />

      <p className="text-sm text-panel-ink-muted">
        No email after a few minutes? Check your spam folder, or{" "}
        {email ? "send it again." : "sign up again below."}
      </p>

      {/* Always rendered so the result is announced when it appears. */}
      <div role="status" aria-atomic="true">
        {resendState.sent && (
          <div className="mt-4 flex gap-2 rounded-control bg-accent px-4 py-3 text-sm text-on-accent">
            <CheckCircleIcon className="mt-0.5 size-4 shrink-0" />
            <p>Sent again. It can take a minute to arrive.</p>
          </div>
        )}
        {resendState.error && (
          <div className="mt-4 -mb-2">
            <ErrorAlert>
              <p>{resendState.error}</p>
            </ErrorAlert>
          </div>
        )}
      </div>

      {email && !resendState.sent && (
        <form action={resendAction} className="mt-4">
          <button
            type="submit"
            disabled={resendPending}
            aria-busy={resendPending || undefined}
            className={secondaryButtonClass + (resendPending ? "cursor-wait" : "")}
          >
            {resendPending && <SpinnerIcon className="size-4" />}
            {resendPending ? "Sending…" : "Send the link again"}
          </button>
        </form>
      )}

      <div className="mt-8 text-center text-sm text-panel-ink-muted">
        <p>
          Wrong address?{" "}
          <Link href="/signup" className={panelLinkClass}>
            Sign up again
          </Link>
        </p>
        <p>
          Already confirmed?{" "}
          <Link href="/login" className={panelLinkClass}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
