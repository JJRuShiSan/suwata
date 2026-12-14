import type { entries, moodColors, moods, tasks, users } from "@/db/schema";

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Entry = typeof entries.$inferSelect;
export type NewEntry = typeof entries.$inferInsert;

export type MoodColorRow = typeof moodColors.$inferSelect;
export type MoodRow = typeof moods.$inferSelect;

export type TaskRow = typeof tasks.$inferSelect;
