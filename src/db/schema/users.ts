import { sql } from "drizzle-orm";
import { pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/** Light, Dark, or Match my device. */
export const themePreference = pgEnum("theme_preference", ["system", "light", "dark"]);

/**
 * public.users — mirrors auth.users.id. Rows are created by the
 * on_auth_user_created trigger, never by the app.
 *
 * Source of truth for the table is db/migrations; keep this in sync by hand.
 */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),
    /** Null until chosen (e.g. a first-time Google user). Unique, case-insensitive. */
    username: text("username"),
    displayName: text("display_name"),
    bio: text("bio"),
    avatarPath: text("avatar_path"),
    motivationImagePath: text("motivation_image_path"),
    /** IANA timezone name; every local_date is computed from it. */
    timezone: text("timezone").notNull().default("UTC"),
    theme: themePreference("theme").notNull().default("system"),
    welcomeSentAt: timestamp("welcome_sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_users_username_lower").on(sql`lower(${t.username})`)],
);
