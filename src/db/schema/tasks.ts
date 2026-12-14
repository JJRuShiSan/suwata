import { sql } from "drizzle-orm";
import { date, foreignKey, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * public.tasks — the member's to-dos. Sub-tasks are tasks with a parent_id (one level
 * only, a database trigger enforces it). Always private. Soft delete via deleted_at.
 *
 * Source of truth for the table is db/migrations; keep this in sync by hand.
 */
export const tasks = pgTable(
  "tasks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").notNull(),
    parentId: uuid("parent_id"),
    title: text("title").notNull(),
    description: text("description"),
    /** Optional due day, the member's own calendar day as YYYY-MM-DD. */
    dueLocalDate: date("due_local_date", { mode: "string" }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    unique("uq_tasks_user_client").on(t.userId, t.clientId),
    unique("uq_tasks_user_id").on(t.userId, t.id),
    foreignKey({
      name: "fk_tasks_parent",
      columns: [t.userId, t.parentId],
      foreignColumns: [t.userId, t.id],
    }).onDelete("cascade"),
    index("ix_tasks_user_position")
      .on(t.userId, t.position)
      .where(sql`${t.deletedAt} is null and ${t.parentId} is null`),
    index("ix_tasks_user_parent")
      .on(t.userId, t.parentId, t.position)
      .where(sql`${t.parentId} is not null`),
  ],
);
