"use client";

import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ErrorAlert } from "@/components/auth/form-parts";
import { AlertCircleIcon, EyeIcon, LockIcon, SpinnerIcon } from "@/components/icons";
import { useAutosave } from "@/hooks/use-autosave";
import { useUpdateEntry } from "@/hooks/use-entries";
import type { EntryDetail } from "@/types/entries";
import { DeleteEntryButton } from "./delete-entry-button";
import { isApiClientError } from "@/lib/api/client";
import { selectDirty, selectHeldEmpty, useEditorStore } from "@/stores/editor.store";
import { ENTRY_LIMITS } from "@/validators/entries.validator";

// Each string ends with a space so classes can be appended safely.
const buttonBase =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control px-5 text-base font-semibold " +
  "transition-colors duration-150 active:translate-y-px disabled:cursor-wait ";
const accentButton = buttonBase + "bg-accent text-on-accent hover:bg-accent-hover ";
// Disabled uses palette tokens only (design system §10), never opacity.
const primaryButton =
  buttonBase +
  "bg-primary text-on-primary hover:bg-primary-hover " +
  "disabled:cursor-not-allowed disabled:border disabled:border-border-strong disabled:bg-surface disabled:text-ink-subtle ";

/**
 * The "What do you feel?" panel (README → New entry). Saves as you write.
 * New entry: Cancel keeps a draft, Submit publishes. Existing entry (`entry`): a draft
 * can still be submitted, a published one is simply Done; either can be deleted.
 */
export function EntryEditor({ entry }: { entry?: EntryDetail }) {
  const router = useRouter();
  const existing = entry !== undefined;
  const published = entry?.status === "published";
  const backTo = existing ? "/journals" : "/home";
  const titleId = useId();
  const [ready, setReady] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const title = useEditorStore((s) => s.title);
  const body = useEditorStore((s) => s.body);
  const status = useEditorStore((s) => s.status);
  const dirty = useEditorStore(selectDirty);
  const setTitle = useEditorStore((s) => s.setTitle);
  const setBody = useEditorStore((s) => s.setBody);

  const { flush } = useAutosave();
  const { mutateAsync: updateEntry } = useUpdateEntry();

  // Every visit to /journals/new starts a new entry; the edit page opens its entry.
  // `entry` is fixed for the page's life (the page remounts per entry).
  const initial = useRef(entry);
  useEffect(() => {
    const store = useEditorStore.getState();
    if (initial.current) store.load(initial.current);
    else store.reset();
    setReady(true);
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    content: entry?.body ?? "",
    contentType: "markdown",
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, codeBlock: false, code: false, link: false }),
      Markdown,
      Placeholder.configure({ placeholder: "Write what's on your mind. A single line is enough." }),
    ],
    editorProps: {
      attributes: {
        class: "min-h-[18rem] md:min-h-[24rem]",
        "aria-label": "Entry text",
        "aria-multiline": "true",
        role: "textbox",
      },
    },
    onUpdate: ({ editor }) => setBody(editor.getMarkdown()),
  });

  // Warn before closing the tab while an edit hasn't reached the server.
  useEffect(() => {
    if (!dirty && status !== "saving") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, status]);

  const empty = body.trim() === "";
  const tooLong = body.length > ENTRY_LIMITS.bodyMax;

  async function cancel() {
    // Whatever was written is kept as a draft (README → New entry).
    setLeaving(true);
    await flush().catch(() => {});
    router.push(backTo);
  }

  async function submit() {
    if (empty || tooLong) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      await flush();
      const { entryId } = useEditorStore.getState();
      if (!entryId) throw new Error("not saved");
      if (!published) await updateEntry({ id: entryId, status: "published" });
      router.push(backTo);
    } catch (err) {
      setSubmitting(false);
      setSubmitError(
        isApiClientError(err) && err.code === "VALIDATION_ERROR"
          ? err.message
          : "We couldn't save your entry. Check your connection and try again. Your words are still here.",
      );
    }
  }

  return (
    <div className="mx-auto max-w-[72rem] px-4 py-6 md:px-6 md:py-8 lg:px-10">
      <section
        aria-labelledby={titleId}
        className="rounded-card bg-surface-warm px-4 py-5 md:px-8 md:py-7"
      >
        <h1 id={titleId} className="font-display text-3xl font-semibold text-ink">
          What do you feel?
        </h1>

        <label htmlFor="entry-title" className="sr-only">
          Title (optional)
        </label>
        <input
          id="entry-title"
          type="text"
          value={title}
          maxLength={ENTRY_LIMITS.titleMax}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)"
          disabled={!ready || submitting}
          className="mt-4 h-13 w-full rounded-control border border-border-strong bg-surface px-4 font-display text-2xl text-ink"
        />

        <div className="mt-3 rounded-card border border-border-strong bg-surface has-[.ProseMirror:focus]:outline-2 has-[.ProseMirror:focus]:outline-offset-2 has-[.ProseMirror:focus]:outline-focus">
          <Toolbar editor={editor} />
          <div className="entry-prose px-4 pt-3 pb-5 md:px-6" onClick={() => editor?.commands.focus()}>
            <EditorContent editor={editor} />
          </div>
        </div>

        {tooLong && (
          <p className="mt-3 text-sm text-danger">
            This entry is too long. Keep it under {ENTRY_LIMITS.bodyMax.toLocaleString("en-US")} characters.
          </p>
        )}

        <div role="alert" aria-atomic="true">
          {submitError && (
            <div className="mt-4 -mb-2">
              <ErrorAlert>
                <p>{submitError}</p>
              </ErrorAlert>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
            {/* Kept apart from the main actions so it's never hit by mistake. */}
            {existing && (
              <div>
                <DeleteEntryButton entryId={entry.id} entryTitle={entry.title} disabled={submitting || leaving} />
              </div>
            )}
            <SaveStatus empty={empty} />
          </div>
          <div className="grid grid-cols-2 gap-2 md:flex md:items-center">
            <div className="col-span-2 md:col-span-1">
              <VisibilityButton />
            </div>
            {/* New: Cancel. Existing: Close. Either way what was written is kept. */}
            <button
              type="button"
              onClick={cancel}
              disabled={submitting || leaving}
              aria-busy={leaving || undefined}
              className={accentButton}
            >
              {leaving ? "Saving…" : existing ? "Close" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={empty || tooLong || submitting || leaving}
              aria-busy={submitting || undefined}
              className={primaryButton}
            >
              {submitting && <SpinnerIcon className="size-4" />}
              {published ? (submitting ? "Saving…" : "Done") : submitting ? "Submitting…" : "Submit"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/** After this many failed saves in a row, say more than "trying again". */
const PERSISTENT_FAILURES = 3;

/**
 * Quiet text that says where the draft stands. Only "Draft saved" and errors are
 * announced; "Saving…" would be read out on every pause.
 */
function SaveStatus({ empty }: { empty: boolean }) {
  const status = useEditorStore((s) => s.status);
  const published = useEditorStore((s) => s.published);
  const held = useEditorStore(selectHeldEmpty);
  const entryId = useEditorStore((s) => s.entryId);
  const dirty = useEditorStore(selectDirty);
  const [failures, setFailures] = useState(0);

  // Count consecutive failures; any success resets the count.
  useEffect(() => {
    if (status === "error") setFailures((n) => n + 1);
    else if (status === "saved") setFailures(0);
  }, [status]);

  const saving = status === "saving" || (dirty && entryId !== null && status !== "error" && !held);

  return (
    <div className="min-h-6 text-sm">
      <p role="status" aria-live="polite" aria-atomic="true">
        {status === "error" ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <AlertCircleIcon className="size-4 shrink-0" />
            {failures >= PERSISTENT_FAILURES
              ? "Couldn't save. Your words are still here. Check your connection."
              : "Couldn't save. Trying again…"}
          </span>
        ) : status === "saved" && !saving ? (
          <span className="text-ink-muted">{published ? "Saved" : "Draft saved"}</span>
        ) : null}
      </p>
      {saving && <p className="text-ink-muted">Saving…</p>}
      {held ? (
        <p className="text-ink-muted">Write something to save. A published entry can&rsquo;t be empty.</p>
      ) : (
        empty && status === "idle" && <p className="text-ink-muted">Write something to submit.</p>
      )}
    </div>
  );
}

/**
 * Who can see this entry. Only you, for now: sharing with the Community comes later,
 * together with its safeguards.
 */
function VisibilityButton() {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const noteId = useId();

  // Close on Escape or a click elsewhere.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={noteId}
        onClick={() => setOpen((o) => !o)}
        aria-label="Who can see this entry: Only you"
        className={accentButton + "w-full px-4 md:w-auto"}
      >
        <EyeIcon className="size-4" />
        Only you
      </button>
      {open && (
        <div
          id={noteId}
          className="absolute bottom-full left-0 z-10 mb-2 w-[min(18rem,calc(100vw-2rem))] rounded-card border border-border bg-surface p-4 text-sm text-ink md:right-0 md:left-auto"
        >
          <p className="flex items-center gap-2 font-semibold">
            <LockIcon className="size-4 shrink-0 text-ink-muted" />
            Only you can see this entry.
          </p>
          <p className="mt-1 text-ink-muted">Sharing with the Community isn&rsquo;t available yet.</p>
        </div>
      )}
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            heading: e.isActive("heading", { level: 2 }),
            list: e.isActive("bulletList"),
          }
        : null,
  });

  // Until the editor loads, show the same buttons, disabled, so the bar never looks broken.
  const run = (fn: (e: Editor) => void) => () => editor && fn(editor);
  // `state` only arrives with the first editor update; the buttons work as soon as the editor exists.
  const off = !editor;

  return (
    <div role="group" aria-label="Formatting" className="flex gap-1 border-b border-border px-2 py-1.5">
      <ToolButton label="Bold" pressed={!!state?.bold} disabled={off} onClick={run((e) => e.chain().focus().toggleBold().run())}>
        <span aria-hidden="true" className="font-bold">B</span>
      </ToolButton>
      <ToolButton label="Italic" pressed={!!state?.italic} disabled={off} onClick={run((e) => e.chain().focus().toggleItalic().run())}>
        <span aria-hidden="true" className="italic">I</span>
      </ToolButton>
      <ToolButton
        label="Heading"
        pressed={!!state?.heading}
        disabled={off}
        onClick={run((e) => e.chain().focus().toggleHeading({ level: 2 }).run())}
      >
        <span aria-hidden="true" className="font-display font-semibold">H</span>
      </ToolButton>
      <ToolButton
        label="Bulleted list"
        pressed={!!state?.list}
        disabled={off}
        onClick={run((e) => e.chain().focus().toggleBulletList().run())}
      >
        <span aria-hidden="true">•≡</span>
      </ToolButton>
    </div>
  );
}

function ToolButton({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={
        "inline-flex size-9 items-center justify-center rounded-control text-base text-ink transition-colors duration-150 disabled:text-ink-subtle " +
        (pressed ? "bg-accent text-on-accent" : "hover:bg-canvas")
      }
    >
      {children}
    </button>
  );
}
