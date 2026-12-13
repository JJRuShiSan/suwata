import Link from "next/link";
import { LockIcon, UsersIcon } from "@/components/icons";
import { formatLocalDate } from "@/lib/calendar";
import type { EntrySummary } from "@/types/entries";

/**
 * One entry in a list (Home, Calendar): title, optional date, preview, visibility.
 * The whole row opens the entry; the title is the link's accessible name.
 */
export function EntryRow({ entry, showDate = true }: { entry: EntrySummary; showDate?: boolean }) {
  const shared = entry.visibility === "community";
  return (
    <li className="relative px-5 py-4 transition-colors duration-150 hover:bg-canvas md:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="font-display text-xl font-semibold">
          <Link
            href={`/journals/${entry.id}/edit`}
            className={`rounded-control after:absolute after:inset-0 ${entry.title ? "text-ink" : "text-ink-muted italic"}`}
          >
            {entry.title ?? "Untitled"}
          </Link>
        </h3>
        {showDate && (
          <time dateTime={entry.localDate} className="text-sm text-ink-muted">
            {formatLocalDate(entry.localDate, "short")}
          </time>
        )}
      </div>
      {entry.excerpt && <p className="mt-1 line-clamp-2 text-base text-ink-muted">{entry.excerpt}</p>}
      <p className="mt-2 flex flex-wrap items-center gap-3 text-sm">
        <span className={`inline-flex items-center gap-1.5 ${shared ? "text-accent-strong" : "text-ink-muted"}`}>
          {shared ? <UsersIcon className="size-4" /> : <LockIcon className="size-4" />}
          {shared ? "Community" : "Only you"}
        </span>
        {entry.status === "draft" && <span className="text-ink-subtle">Draft</span>}
      </p>
    </li>
  );
}
