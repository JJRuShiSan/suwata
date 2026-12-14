"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { SpinnerIcon, UserIcon } from "@/components/icons";
import { LandscapeMark } from "@/components/brand/landscape-mark";
import { Avatar } from "@/components/ui/avatar";
import { useRemoveAvatar, useUploadAvatar } from "@/hooks/use-profile";
import { useUpdateMe } from "@/hooks/use-session-user";
import { isApiClientError } from "@/lib/api/client";
import { AVATAR_LIMITS } from "@/lib/avatar";
import type { Me } from "@/types/users";
import { PROFILE_LIMITS } from "@/validators/users.validator";
import {
  FieldMessage,
  SettingCard,
  SettingsGroup,
  accentButton,
  hintClass,
  inputClass,
  labelClass,
  primaryButton,
} from "./settings-parts";

/** Photo, name, username and bio. */
export function ProfileSettings({ me }: { me: Me }) {
  return (
    <SettingsGroup id="profile-settings" title="Profile settings">
      <SettingCard
        icon={
          // No photo yet: the same sky-and-hills picture as at the top of the page.
          me.avatarPath ? (
            <Avatar name={me.displayName ?? me.username} path={me.avatarPath} className="size-10 text-sm" />
          ) : (
            <LandscapeMark className="size-10" />
          )
        }
        title="Photo"
        about="A JPEG, PNG or WebP, up to 2 MB. Only you see it for now."
        control={<PhotoField me={me} />}
      />
      <SettingCard icon={<UserIcon />} title="About you" about="Your name, username and bio.">
        <AboutForm me={me} />
      </SettingCard>
    </SettingsGroup>
  );
}

function PhotoField({ me }: { me: Me }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  const [error, setError] = useState<string | null>(null);
  const busy = upload.isPending || remove.isPending;

  function choose(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > AVATAR_LIMITS.maxBytes) return setError("Choose a photo under 2 MB.");
    upload.mutate(file, {
      onError: (err) => setError(isApiClientError(err) ? err.message : "We couldn't save your photo. Try again."),
    });
  }

  return (
    <div className="flex flex-col items-start gap-2 md:items-end">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={input}
          type="file"
          accept={AVATAR_LIMITS.types.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={busy}
          aria-busy={upload.isPending || undefined}
          onClick={() => input.current?.click()}
          className={accentButton}
        >
          {upload.isPending && <SpinnerIcon className="size-4" />}
          {me.avatarPath ? "Change photo" : "Add a photo"}
        </button>
        {me.avatarPath && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError(null);
              remove.mutate(undefined, { onError: () => setError("We couldn't remove your photo. Try again.") });
            }}
            className="inline-flex min-h-11 items-center gap-2 px-2 font-semibold text-accent-strong underline decoration-1 underline-offset-4 hover:decoration-2 disabled:cursor-wait focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {remove.isPending && <SpinnerIcon className="size-4" />}
            Remove photo
          </button>
        )}
      </div>
      <div role="alert" aria-atomic="true" className="w-full">
        {error && <p className="text-sm font-semibold text-danger">{error}</p>}
      </div>
    </div>
  );
}

function AboutForm({ me }: { me: Me }) {
  const ids = { name: useId(), username: useId(), bio: useId(), nameErr: useId(), userErr: useId(), bioErr: useId() };
  const update = useUpdateMe();
  const [displayName, setDisplayName] = useState(me.displayName ?? "");
  const [username, setUsername] = useState(me.username ?? "");
  const [bio, setBio] = useState(me.bio ?? "");
  const [fields, setFields] = useState<Record<string, string[] | undefined>>({});
  const [status, setStatus] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const changed =
    displayName.trim() !== (me.displayName ?? "") ||
    username.trim() !== (me.username ?? "") ||
    bio.trim() !== (me.bio ?? "");

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!changed || update.isPending) return;
    setFields({});
    setFormError(null);
    setStatus(null);
    update.mutate(
      {
        displayName: displayName.trim() !== (me.displayName ?? "") ? displayName : undefined,
        username: username.trim() !== (me.username ?? "") ? username : undefined,
        bio: bio.trim() !== (me.bio ?? "") ? bio : undefined,
      },
      {
        onSuccess: (saved) => {
          // Show what was stored (trimmed, empty name cleared).
          setDisplayName(saved.displayName ?? "");
          setUsername(saved.username ?? "");
          setBio(saved.bio ?? "");
          setStatus("Saved.");
        },
        onError: (err) => {
          if (isApiClientError(err) && err.fields) setFields(err.fields);
          else setFormError(isApiClientError(err) ? err.message : "We couldn't save your profile. Try again.");
        },
      },
    );
  }

  const err = (k: string) => fields[k]?.[0];

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div>
        <label htmlFor={ids.name} className={labelClass}>
          Name
        </label>
        <input
          id={ids.name}
          value={displayName}
          maxLength={PROFILE_LIMITS.displayNameMax}
          autoComplete="name"
          onChange={(e) => {
            setDisplayName(e.target.value);
            setStatus(null);
          }}
          aria-invalid={err("displayName") ? true : undefined}
          aria-describedby={err("displayName") ? ids.nameErr : undefined}
          className={`mt-2 h-11 ${inputClass}`}
        />
        <FieldMessage id={ids.nameErr} message={err("displayName")} />
      </div>

      <div>
        <label htmlFor={ids.username} className={labelClass}>
          Username
        </label>
        <div className="relative mt-2">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-base text-ink-muted"
          >
            @
          </span>
          <input
            id={ids.username}
            value={username}
            maxLength={PROFILE_LIMITS.usernameMax}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => {
              setUsername(e.target.value);
              setStatus(null);
            }}
            aria-invalid={err("username") ? true : undefined}
            aria-describedby={`${ids.userErr}-hint${err("username") ? ` ${ids.userErr}` : ""}`}
            className={`h-11 pl-8 ${inputClass}`}
          />
        </div>
        <p id={`${ids.userErr}-hint`} className={hintClass}>
          {PROFILE_LIMITS.usernameMin}–{PROFILE_LIMITS.usernameMax} letters, numbers or underscores. You can sign in
          with it.
        </p>
        <FieldMessage id={ids.userErr} message={err("username")} />
      </div>

      <div>
        <label htmlFor={ids.bio} className={labelClass}>
          Bio <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <textarea
          id={ids.bio}
          value={bio}
          rows={3}
          maxLength={PROFILE_LIMITS.bioMax}
          onChange={(e) => {
            setBio(e.target.value);
            setStatus(null);
          }}
          aria-invalid={err("bio") ? true : undefined}
          aria-describedby={`${ids.bioErr}-count${err("bio") ? ` ${ids.bioErr}` : ""}`}
          placeholder="A line or two about you"
          className={`mt-2 resize-y py-2 ${inputClass}`}
        />
        <p id={`${ids.bioErr}-count`} className={hintClass}>
          {bio.length}/{PROFILE_LIMITS.bioMax}
          <span className="sr-only"> characters used</span>
        </p>
        <FieldMessage id={ids.bioErr} message={err("bio")} />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={update.isPending}
          aria-busy={update.isPending || undefined}
          className={primaryButton}
        >
          {update.isPending && <SpinnerIcon className="size-4" />}
          Save changes
        </button>
        <p role="status" aria-live="polite" className="text-sm text-ink-muted">
          {status}
        </p>
      </div>
      <div role="alert" aria-atomic="true">
        {formError && <p className="text-sm font-semibold text-danger">{formError}</p>}
      </div>
    </form>
  );
}
