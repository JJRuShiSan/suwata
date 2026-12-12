import type { LocalDate } from "@/lib/calendar";

/** One entry in a list (Home, My Entries), as returned by GET /api/entries. */
export type EntrySummary = {
  id: string;
  title: string | null;
  /** Plain-text preview of the body. */
  excerpt: string;
  localDate: LocalDate;
  status: "draft" | "published";
  visibility: "private" | "community";
  /** ISO 8601. */
  updatedAt: string;
};

/** GET /api/entries/streak. */
export type Streak = {
  /** Consecutive days with an entry, ending today or yesterday. */
  days: number;
  wroteToday: boolean;
  /** Today in the member's timezone. */
  today: LocalDate;
};

/** One entry in full, as the editor needs it (POST/PATCH/GET /api/entries/...). */
export type EntryDetail = {
  id: string;
  clientId: string;
  title: string | null;
  /** Markdown. */
  body: string;
  status: "draft" | "published";
  visibility: "private" | "community";
  localDate: LocalDate;
  /** ISO 8601. */
  createdAt: string;
  updatedAt: string;
};
