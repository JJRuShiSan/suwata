"use client";

import Link from "next/link";
import { useEntry } from "@/hooks/use-entries";
import { isApiClientError } from "@/lib/api/client";
import { EntryEditor } from "./entry-editor";

/** Loads one of the member's entries, then opens it in the editor. */
export function EditEntry({ entryId }: { entryId: string }) {
  const { data: entry, isPending, isError, error, refetch } = useEntry(entryId);

  if (isPending) {
    return (
      <div className="mx-auto max-w-[72rem] px-4 py-6 md:px-6 md:py-8 lg:px-10">
        <div className="rounded-card bg-surface-warm px-4 py-5 md:px-8 md:py-7" aria-busy="true">
          <p className="text-base text-ink-muted">Opening your entry…</p>
        </div>
      </div>
    );
  }

  if (isError) {
    const missing = isApiClientError(error) && error.code === "NOT_FOUND";
    return (
      <div className="mx-auto max-w-[72rem] px-4 py-8 md:px-6 lg:px-10">
        <div className="rounded-card border border-border bg-surface p-6">
          <h1 className="font-display text-2xl font-semibold text-ink">
            {missing ? "We couldn't find that entry." : "We couldn't open that entry."}
          </h1>
          <p className="mt-2 text-base text-ink-muted">
            {missing ? "It may have been deleted." : "Check your connection and try again."}
          </p>
          <div className="mt-4 flex flex-wrap gap-4">
            {!missing && (
              <button type="button" onClick={() => refetch()} className="py-2 font-semibold text-accent-strong underline underline-offset-4">
                Try again
              </button>
            )}
            <Link href="/journals" className="py-2 font-semibold text-accent-strong underline underline-offset-4">
              Back to your journal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <EntryEditor key={entry.id} entry={entry} />;
}
