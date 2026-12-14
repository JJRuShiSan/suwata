"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useId, useMemo, useState } from "react";
import { signOut } from "@/app/(auth)/actions";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useDeleteAccount } from "@/hooks/use-profile";
import { useUpdateMe } from "@/hooks/use-session-user";
import { isApiClientError } from "@/lib/api/client";
import { applyTheme, type Theme } from "@/lib/theme";
import type { Me } from "@/types/users";
import { CheckIcon, ContrastIcon, DownloadIcon, GlobeIcon, LogOutIcon, TrashIcon } from "@/components/icons";
import { SettingCard, SettingsGroup, accentButton, dangerButton, hintClass, inputClass } from "./settings-parts";

/** Time zone, theme, export, sign out and delete account, each on its own card. */
export function GeneralSettings({ me }: { me: Me }) {
  return (
    <SettingsGroup id="general-settings" title="General settings">
      <SettingCard
        icon={<GlobeIcon />}
        title="Time zone"
        about="Decides which day your entries, moods and tasks belong to."
        control={<TimeZoneField key={me.timezone} me={me} />}
      />
      <SettingCard
        icon={<ContrastIcon />}
        title="Theme"
        titleId="theme-title"
        about="Saved to your account, so it follows you to every device."
        control={<ThemeField me={me} labelledBy="theme-title" />}
      />
      <SettingCard
        icon={<DownloadIcon />}
        title="Export your data"
        about="Your journal as Markdown, or everything (entries, moods and tasks) as JSON."
        control={
          <div className="flex flex-wrap gap-2">
            <a href="/api/users/me/export?format=markdown" download className={`w-full sm:w-auto ${accentButton}`}>
              Journal (Markdown)
            </a>
            <a href="/api/users/me/export?format=json" download className={`w-full sm:w-auto ${accentButton}`}>
              Everything (JSON)
            </a>
          </div>
        }
      />
      <SettingCard
        icon={<LogOutIcon />}
        title="Sign out"
        about="Your journal stays safe until you sign in again."
        control={
          // The next person on this device starts from their own theme.
          <form action={signOut} onSubmit={() => applyTheme("system")}>
            <button type="submit" className={accentButton}>
              Sign out
            </button>
          </form>
        }
      />
      <SettingCard
        icon={<TrashIcon />}
        danger
        title="Delete account"
        about="Deletes your account and everything in it, at once. This can't be undone."
        control={<DeleteAccount me={me} />}
      />
    </SettingsGroup>
  );
}

function TimeZoneField({ me }: { me: Me }) {
  const id = useId();
  const hintId = useId();
  const queryClient = useQueryClient();
  const update = useUpdateMe();
  const [status, setStatus] = useState<string | null>(null);
  // Picking a zone doesn't save yet: arrow keys in a closed select step through every zone.
  const [picked, setPicked] = useState(me.timezone);
  const device = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  const zones = useMemo(() => {
    const all = Intl.supportedValuesOf("timeZone");
    return all.includes(me.timezone) ? all : [me.timezone, ...all];
  }, [me.timezone]);

  function save(timezone: string) {
    setPicked(timezone);
    if (timezone === me.timezone) return;
    setStatus("Saving…");
    update.mutate(
      { timezone },
      {
        // "Today" may have moved: every day-based list refetches.
        onSuccess: () => {
          setStatus("Saved.");
          void queryClient.invalidateQueries();
        },
        onError: (err) =>
          setStatus(isApiClientError(err) ? err.message : "We couldn't change your time zone. Try again."),
      },
    );
  }

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        Time zone
      </label>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <select
          id={id}
          value={picked}
          disabled={update.isPending}
          aria-describedby={hintId}
          onChange={(e) => {
            setPicked(e.target.value);
            setStatus(null);
          }}
          className={`h-11 w-full md:w-64 ${inputClass} disabled:cursor-wait`}
        >
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replaceAll("_", " ")}
            </option>
          ))}
        </select>
        {picked !== me.timezone && (
          <button type="button" onClick={() => save(picked)} disabled={update.isPending} className={accentButton}>
            Save time zone
          </button>
        )}
        {device && device !== me.timezone && picked === me.timezone && (
          <button
            type="button"
            onClick={() => save(device)}
            disabled={update.isPending}
            className="inline-flex min-h-11 items-center font-semibold text-accent-strong underline decoration-1 underline-offset-4 hover:decoration-2 focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Use this device&rsquo;s ({device.replaceAll("_", " ")})
          </button>
        )}
      </div>
      <p id={hintId} role="status" aria-live="polite" className={hintClass}>
        {status}
      </p>
    </div>
  );
}

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match my device" },
];

function ThemeField({ me, labelledBy }: { me: Me; labelledBy: string }) {
  const name = useId();
  const update = useUpdateMe();
  const [error, setError] = useState<string | null>(null);

  function choose(theme: Theme) {
    if (theme === me.theme) return;
    const before = me.theme;
    setError(null);
    applyTheme(theme); // show it at once
    update.mutate(
      { theme },
      {
        onError: () => {
          applyTheme(before);
          setError("We couldn't save your theme. Try again.");
        },
      },
    );
  }

  return (
    // One choice at a time: a slow failed save can't undo a later one.
    <fieldset aria-labelledby={labelledBy} disabled={update.isPending}>
      <div className="grid grid-cols-1 gap-2 md:flex md:flex-wrap">
        {THEME_OPTIONS.map((o) => (
          <label
            key={o.value}
            className={
              "relative inline-flex h-11 cursor-pointer items-center has-disabled:cursor-wait gap-2 rounded-full border px-5 text-base font-semibold transition-colors duration-150 " +
              "has-focus-visible:outline-[3px] has-focus-visible:outline-offset-2 has-focus-visible:outline-focus " +
              (me.theme === o.value
                ? "border-accent-strong bg-accent text-on-accent"
                : "border-border-strong bg-surface text-ink hover:bg-canvas")
            }
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={me.theme === o.value}
              onChange={() => choose(o.value)}
              className="sr-only"
            />
            {me.theme === o.value && <CheckIcon className="size-4" />}
            {o.label}
          </label>
        ))}
      </div>
      <div role="alert" aria-atomic="true">
        {error && <p className="mt-2 text-sm font-semibold text-danger">{error}</p>}
      </div>
    </fieldset>
  );
}

function DeleteAccount({ me }: { me: Me }) {
  const id = useId();
  const remove = useDeleteAccount();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const username = me.username ?? "";
  const matches = username !== "" && typed.trim().toLowerCase() === username.toLowerCase();

  function close() {
    setOpen(false);
    setTyped("");
    setError(null);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={dangerButton}>
        Delete my account
      </button>
      <ConfirmDialog
        open={open}
        title="Delete your account?"
        confirmLabel="Delete everything"
        cancelLabel="Keep my account"
        danger
        pending={remove.isPending}
        confirmDisabled={!matches}
        error={error}
        onCancel={close}
        onConfirm={() =>
          remove.mutate(typed, {
            onSuccess: () => {
              applyTheme("system");
              window.location.assign("/login?deleted=1");
            },
            onError: (err) =>
              setError(isApiClientError(err) ? err.message : "We couldn't delete your account. Try again."),
          })
        }
      >
        <p>Your entries, moods, tasks and photo will be deleted at once. This can&rsquo;t be undone.</p>
        <p className="mt-3">You may want to export your data first.</p>
        <label htmlFor={id} className="mt-4 block text-base font-semibold text-ink">
          Type <strong className="font-bold">{username}</strong> to confirm
        </label>
        <input
          id={id}
          value={typed}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => {
            setTyped(e.target.value);
            setError(null);
          }}
          className={`mt-3 h-11 ${inputClass}`}
        />
      </ConfirmDialog>
    </>
  );
}
