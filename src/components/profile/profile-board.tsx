"use client";

import type { ReactNode } from "react";
import { LandscapeMark } from "@/components/brand/landscape-mark";
import { Avatar } from "@/components/ui/avatar";
import { useSessionUser } from "@/hooks/use-session-user";
import { GeneralSettings } from "./general-settings";
import { ProfileSettings } from "./profile-settings";

/**
 * Profile (README → Profile), following the owner's wireframe: the photo, the name over
 * a lavender rule, the bio, then the Profile settings and General settings groups, each
 * setting on its own card.
 */
export function ProfileBoard() {
  const { data: me, isPending, isError, refetch } = useSessionUser();

  if (isPending) {
    return (
      <Page>
        <p className="text-base text-ink-muted" aria-busy="true">
          Loading your profile…
        </p>
      </Page>
    );
  }
  if (isError || !me) {
    return (
      <Page>
        <p className="text-base text-danger">
          We couldn&rsquo;t load your profile.{" "}
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex min-h-11 items-center font-semibold text-accent-strong underline underline-offset-4"
          >
            Try again
          </button>
        </p>
      </Page>
    );
  }

  const name = me.displayName ?? me.username ?? "You";
  return (
    <Page>
      <section
        aria-labelledby="profile-name"
        className="flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:gap-10"
      >
        {me.avatarPath ? (
          <Avatar name={name} path={me.avatarPath} className="size-36 text-5xl md:size-44" />
        ) : (
          <LandscapeMark className="size-36 md:size-44" />
        )}
        <div className="w-full min-w-0 flex-1 text-center sm:pt-4 sm:text-left">
          <h1 id="profile-name" className="font-display text-4xl font-semibold break-words text-ink md:text-5xl">
            {name}
          </h1>
          {me.username && <p className="mt-1 text-base text-ink-muted">@{me.username}</p>}
          <div aria-hidden="true" className="mt-3 h-[3px] w-full rounded-full bg-accent-line" />
          <p className="mt-3 max-w-prose text-lg whitespace-pre-wrap text-ink">
            {me.bio ?? <span className="text-ink-muted">No bio yet. Add one in Profile settings.</span>}
          </p>
        </div>
      </section>

      <ProfileSettings me={me} />
      <GeneralSettings me={me} />
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-4xl px-4 py-8 md:px-6 md:py-12">{children}</div>;
}
