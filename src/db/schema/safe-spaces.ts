import { sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { entries } from "./entries";
import { users } from "./users";

export const safeSpaceRole = pgEnum("safe_space_role", ["owner", "member"]);
export const safeSpaceEntryStatus = pgEnum("safe_space_entry_status", ["pending", "approved", "rejected"]);

/**
 * Safe Spaces: small private groups (at most 10 people) where members share journal
 * entries and comment on them. The database enforces the member limit, the single owner,
 * ownership handover, and which entries can be shared or commented on (see the migration).
 *
 * Source of truth for the tables is db/migrations; keep this in sync by hand.
 */
export const safeSpaces = pgTable("safe_spaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  /** Members' shared entries wait for the owner's approval. */
  requireApproval: boolean("require_approval").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Who is in a space. Exactly one owner; the longest-standing member takes over. */
export const safeSpaceMembers = pgTable(
  "safe_space_members",
  {
    spaceId: uuid("space_id")
      .notNull()
      .references(() => safeSpaces.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: safeSpaceRole("role").notNull().default("member"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.spaceId, t.userId] }),
    uniqueIndex("uq_safe_space_members_owner").on(t.spaceId).where(sql`${t.role} = 'owner'`),
    index("ix_safe_space_members_user").on(t.userId),
  ],
);

/** Invite codes. Each expires (7 days by default) and can be revoked. */
export const safeSpaceInvites = pgTable(
  "safe_space_invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    spaceId: uuid("space_id")
      .notNull()
      .references(() => safeSpaces.id, { onDelete: "cascade" }),
    /** Random, made by the server: [A-Za-z0-9_-]{16,64}. */
    code: text("code").notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at", { withTimezone: true })
      .notNull()
      .default(sql`now() + interval '7 days'`),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("uq_safe_space_invites_code").on(t.code),
    index("ix_safe_space_invites_space").on(t.spaceId, t.createdAt.desc()),
  ],
);

/**
 * An entry shared to a space: a link, not a copy. The database sets status on insert
 * (pending only when the space requires approval and the author isn't the owner), sends
 * an approved entry back to pending when its author edits it in such a space, and
 * approves pending entries when approval is turned off or their author becomes owner.
 */
export const safeSpaceEntries = pgTable(
  "safe_space_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    spaceId: uuid("space_id").notNull(),
    entryId: uuid("entry_id").notNull(),
    authorId: uuid("author_id").notNull(),
    status: safeSpaceEntryStatus("status").notNull().default("pending"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    sharedAt: timestamp("shared_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("uq_safe_space_entries_space_entry").on(t.spaceId, t.entryId),
    unique("uq_safe_space_entries_id_space").on(t.id, t.spaceId),
    foreignKey({
      name: "fk_safe_space_entries_member",
      columns: [t.spaceId, t.authorId],
      foreignColumns: [safeSpaceMembers.spaceId, safeSpaceMembers.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_safe_space_entries_entry",
      columns: [t.authorId, t.entryId],
      foreignColumns: [entries.userId, entries.id],
    }).onDelete("cascade"),
    index("ix_safe_space_entries_space_feed").on(t.spaceId, t.status, t.sharedAt.desc()),
    index("ix_safe_space_entries_entry").on(t.entryId),
  ],
);

/** Comments on a shared entry, one level of replies. Soft delete keeps threads readable and clears the text. */
export const safeSpaceComments = pgTable(
  "safe_space_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    shareId: uuid("share_id").notNull(),
    spaceId: uuid("space_id").notNull(),
    authorId: uuid("author_id").notNull(),
    parentId: uuid("parent_id"),
    /** Null exactly when the comment is deleted (deleting clears the text). */
    body: text("body"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedBy: uuid("deleted_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [
    unique("uq_safe_space_comments_share_id").on(t.shareId, t.id),
    foreignKey({
      name: "fk_safe_space_comments_share",
      columns: [t.shareId, t.spaceId],
      foreignColumns: [safeSpaceEntries.id, safeSpaceEntries.spaceId],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_safe_space_comments_member",
      columns: [t.spaceId, t.authorId],
      foreignColumns: [safeSpaceMembers.spaceId, safeSpaceMembers.userId],
    }).onDelete("cascade"),
    foreignKey({
      name: "fk_safe_space_comments_parent",
      columns: [t.shareId, t.parentId],
      foreignColumns: [t.shareId, t.id],
    }).onDelete("cascade"),
    index("ix_safe_space_comments_share").on(t.shareId, t.createdAt),
    index("ix_safe_space_comments_member").on(t.spaceId, t.authorId),
    index("ix_safe_space_comments_parent")
      .on(t.shareId, t.parentId)
      .where(sql`${t.parentId} is not null`),
  ],
);
