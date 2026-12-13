import { date, foreignKey, index, integer, pgTable, primaryKey, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * public.mood_colors — each member's own moods: a name and a colour (#RRGGBB). Every
 * member starts with the six defaults (lib/mood.ts DEFAULT_MOOD_COLORS).
 *
 * Source of truth for the tables is db/migrations; keep this in sync by hand.
 */
export const moodColors = pgTable(
  "mood_colors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    /** Uppercase #RRGGBB. */
    color: text("color").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("uq_mood_colors_user_id").on(t.userId, t.id), index("ix_mood_colors_user_position").on(t.userId, t.position)],
);

/**
 * public.moods — one row per member per day: an optional mood colour and an optional
 * short note (separate from journal entries). Removing a mood colour clears it here.
 */
export const moods = pgTable(
  "moods",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** The member's own calendar day (users.timezone), as YYYY-MM-DD. */
    localDate: date("local_date", { mode: "string" }).notNull(),
    moodColorId: uuid("mood_color_id"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.localDate] }),
    // The migration's rule is ON DELETE SET NULL (mood_color_id), a column list Drizzle
    // can't express. Never "fix" it to a plain SET NULL: that would null user_id too.
    foreignKey({
      name: "fk_moods_mood_color",
      columns: [t.userId, t.moodColorId],
      foreignColumns: [moodColors.userId, moodColors.id],
    }),
  ],
);
