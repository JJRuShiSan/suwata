import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * The Safe Spaces tables' own rules (npm run test:int), checked in the database itself:
 * the member limit, ownership handover, what can be shared and commented on, and row
 * level security as a signed-in member sees it.
 * Creates throwaway auth users and deletes them (their spaces go with the cascade).
 */

const admin = postgres(process.env.DIRECT_URL!, { max: 1, onnotice: () => {} });
const created: string[] = [];

class Rollback extends Error {}

async function createUser() {
  const id = randomUUID();
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.invalid`}, '{}'::jsonb, now(), now())`;
  created.push(id);
  return id;
}

/** Runs `fn` as the signed-in member `userId`, the way PostgREST would, then rolls back. */
async function asMember<T>(userId: string, fn: (sql: postgres.TransactionSql) => Promise<T>): Promise<T> {
  let result: T;
  await admin
    .begin(async (sql) => {
      await sql`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: "authenticated" })}, true)`;
      await sql`set local role authenticated`;
      result = await fn(sql);
      throw new Rollback();
    })
    .catch((e) => {
      if (!(e instanceof Rollback)) throw e;
    });
  return result!;
}

/** A space owned by `owner`, with `members` joining one after another (in that order). */
async function seedSpace(owner: string, members: string[] = [], extra: Record<string, unknown> = {}) {
  const [space] = await admin`insert into public.safe_spaces ${admin({ name: "Test space", ...extra })} returning id`;
  const spaceId = space.id as string;
  await admin`insert into public.safe_space_members (space_id, user_id, role) values (${spaceId}, ${owner}, 'owner')`;
  for (const [i, m] of members.entries()) {
    await admin`
      insert into public.safe_space_members (space_id, user_id, joined_at)
      values (${spaceId}, ${m}, now() + ${`${i + 1} seconds`}::interval)`;
  }
  return spaceId;
}

async function seedEntry(userId: string, extra: Record<string, unknown> = {}) {
  const [row] = await admin`
    insert into public.entries ${admin({ user_id: userId, client_id: randomUUID(), local_date: "2026-12-21", status: "published", ...extra })}
    returning id`;
  return row.id as string;
}

async function share(spaceId: string, authorId: string, entryId: string) {
  const [row] = await admin`
    insert into public.safe_space_entries (space_id, author_id, entry_id)
    values (${spaceId}, ${authorId}, ${entryId}) returning id, status`;
  return row as { id: string; status: string };
}

async function comment(shareId: string, spaceId: string, authorId: string, parentId: string | null = null) {
  const [row] = await admin`
    insert into public.safe_space_comments (share_id, space_id, author_id, parent_id, body)
    values (${shareId}, ${spaceId}, ${authorId}, ${parentId}, 'Thinking of you') returning id`;
  return row.id as string;
}

async function roles(spaceId: string) {
  const rows = await admin`select user_id, role from public.safe_space_members where space_id = ${spaceId}`;
  return Object.fromEntries(rows.map((r) => [r.user_id, r.role]));
}

const ids = (rows: postgres.RowList<postgres.Row[]>) => rows.map((r) => r.id);

let alice: string, bob: string, cara: string, dan: string;

beforeAll(async () => {
  [alice, bob, cara, dan] = [await createUser(), await createUser(), await createUser(), await createUser()];
});

afterAll(async () => {
  await admin`delete from auth.users where id in ${admin(created)}`;
  await admin.end();
});

describe("safe spaces (database)", () => {
  describe("members", () => {
    it("makes the first member the owner, and allows only one owner", async () => {
      const [space] = await admin`insert into public.safe_spaces (name) values ('Empty') returning id`;
      await expect(
        admin`insert into public.safe_space_members (space_id, user_id) values (${space.id}, ${alice})`,
      ).rejects.toMatchObject({ code: "23514", constraint_name: "ck_safe_space_members_first_owner" });
      // No user owns it, so no cascade would clean it up.
      await admin`delete from public.safe_spaces where id = ${space.id}`;

      const spaceId = await seedSpace(alice, [bob]);
      await expect(
        admin`update public.safe_space_members set role = 'owner' where space_id = ${spaceId} and user_id = ${bob}`,
      ).rejects.toMatchObject({ code: "23505" });
    });

    it("holds at most 10 people", async () => {
      const others = await Promise.all(Array.from({ length: 10 }, () => createUser()));
      const spaceId = await seedSpace(others[0], others.slice(1, 10));
      expect(Object.keys(await roles(spaceId))).toHaveLength(10);
      await expect(
        admin`insert into public.safe_space_members (space_id, user_id) values (${spaceId}, ${alice})`,
      ).rejects.toMatchObject({ code: "23514", constraint_name: "ck_safe_space_members_limit" });
    });

    it("passes ownership to the longest-standing member when the owner leaves", async () => {
      const spaceId = await seedSpace(alice, [bob, cara]);
      await admin`delete from public.safe_space_members where space_id = ${spaceId} and user_id = ${alice}`;
      expect(await roles(spaceId)).toEqual({ [bob]: "owner", [cara]: "member" });
    });

    it("passes ownership on when the owner deletes their account", async () => {
      const owner = await createUser();
      const spaceId = await seedSpace(owner, [cara, bob]);
      await admin`delete from auth.users where id = ${owner}`;
      expect(await roles(spaceId)).toEqual({ [cara]: "owner", [bob]: "member" });
    });

    it("deletes a space when its last member leaves", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      await admin`delete from public.safe_space_members where space_id = ${spaceId} and user_id = ${bob}`;
      await admin`delete from public.safe_space_members where space_id = ${spaceId} and user_id = ${alice}`;
      const left = await admin`select id from public.safe_spaces where id = ${spaceId}`;
      expect(left).toHaveLength(0);
    });

    it("deletes a space cleanly with all its members", async () => {
      const spaceId = await seedSpace(alice, [bob, cara]);
      await admin`delete from public.safe_spaces where id = ${spaceId}`;
      expect(await roles(spaceId)).toEqual({});
    });
  });

  describe("invites", () => {
    it("expire after 7 days by default and need a proper code", async () => {
      const spaceId = await seedSpace(alice);
      const [invite] = await admin`
        insert into public.safe_space_invites (space_id, code, created_by)
        values (${spaceId}, ${"a".repeat(24)}, ${alice})
        returning expires_at - created_at as ttl`;
      expect(invite.ttl).toBe("7 days");
      await expect(
        admin`insert into public.safe_space_invites (space_id, code) values (${spaceId}, 'short')`,
      ).rejects.toMatchObject({ code: "23514" });
      await expect(
        admin`insert into public.safe_space_invites (space_id, code) values (${spaceId}, ${"a".repeat(24)})`,
      ).rejects.toMatchObject({ code: "23505" });
    });
  });

  describe("shared entries", () => {
    it("approves at once unless the space requires approval and the author isn't the owner", async () => {
      const open = await seedSpace(alice, [bob]);
      expect((await share(open, bob, await seedEntry(bob))).status).toBe("approved");

      const reviewed = await seedSpace(alice, [bob], { require_approval: true });
      expect((await share(reviewed, bob, await seedEntry(bob))).status).toBe("pending");
      expect((await share(reviewed, alice, await seedEntry(alice))).status).toBe("approved");
    });

    it("shares only the author's own published, live entries, once per space", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      await expect(share(spaceId, bob, await seedEntry(bob, { status: "draft" }))).rejects.toMatchObject({
        code: "23514",
        constraint_name: "ck_safe_space_entries_published",
      });
      await expect(share(spaceId, bob, await seedEntry(bob, { deleted_at: new Date() }))).rejects.toMatchObject({
        code: "23514",
      });
      // Someone else's entry: the trigger refuses it before the foreign key would.
      await expect(share(spaceId, bob, await seedEntry(alice))).rejects.toMatchObject({
        code: "23514",
        constraint_name: "ck_safe_space_entries_own_entry",
      });
      // Not a member: the foreign key refuses it.
      await expect(share(spaceId, cara, await seedEntry(cara))).rejects.toMatchObject({ code: "23503" });

      const entry = await seedEntry(bob);
      await share(spaceId, bob, entry);
      await expect(share(spaceId, bob, entry)).rejects.toMatchObject({ code: "23505" });
    });

    it("shares one entry to several spaces", async () => {
      const one = await seedSpace(alice, [bob]);
      const two = await seedSpace(cara, [bob]);
      const entry = await seedEntry(bob);
      await share(one, bob, entry);
      await share(two, bob, entry);
      const rows = await admin`select space_id from public.safe_space_entries where entry_id = ${entry}`;
      expect(rows).toHaveLength(2);
    });

    it("removes an entry from every space when it is deleted or unpublished", async () => {
      const one = await seedSpace(alice, [bob]);
      const two = await seedSpace(cara, [bob]);
      const deleted = await seedEntry(bob);
      const unpublished = await seedEntry(bob);
      for (const e of [deleted, unpublished]) {
        await share(one, bob, e);
        await share(two, bob, e);
      }
      await admin`update public.entries set deleted_at = now() where id = ${deleted}`;
      await admin`update public.entries set status = 'draft' where id = ${unpublished}`;
      const rows = await admin`select id from public.safe_space_entries where entry_id in (${deleted}, ${unpublished})`;
      expect(rows).toHaveLength(0);
    });

    it("sends an edited entry back for approval, only where approval is on and the author isn't the owner", async () => {
      const reviewed = await seedSpace(alice, [bob], { require_approval: true });
      const open = await seedSpace(cara, [bob]);
      const entry = await seedEntry(bob, { title: "Before" });
      const inReviewed = await share(reviewed, bob, entry);
      const inOpen = await share(open, bob, entry);
      await admin`update public.safe_space_entries set status = 'approved', reviewed_by = ${alice}, reviewed_at = now() where id = ${inReviewed.id}`;

      const statuses = async () =>
        Object.fromEntries(
          (await admin`select id, status, reviewed_by from public.safe_space_entries where entry_id = ${entry}`).map((r) => [
            r.id,
            { status: r.status, reviewedBy: r.reviewed_by },
          ]),
        );

      // Saving the same text again changes nothing.
      await admin`update public.entries set title = 'Before' where id = ${entry}`;
      expect((await statuses())[inReviewed.id]).toEqual({ status: "approved", reviewedBy: alice });

      await admin`update public.entries set title = 'After' where id = ${entry}`;
      expect(await statuses()).toEqual({
        [inReviewed.id]: { status: "pending", reviewedBy: null },
        [inOpen.id]: { status: "approved", reviewedBy: null },
      });

      // The owner's own entries never wait.
      const alicesEntry = await seedEntry(alice);
      const alicesShare = await share(reviewed, alice, alicesEntry);
      await admin`update public.entries set body = 'Changed' where id = ${alicesEntry}`;
      const [own] = await admin`select status from public.safe_space_entries where id = ${alicesShare.id}`;
      expect(own.status).toBe("approved");
    });

    it("hides an edited entry and its comments from the group until it is approved again", async () => {
      const spaceId = await seedSpace(alice, [bob, cara], { require_approval: true });
      const entry = await seedEntry(bob);
      const shared = await share(spaceId, bob, entry);
      await admin`update public.safe_space_entries set status = 'approved' where id = ${shared.id}`;
      await comment(shared.id, spaceId, cara);

      const seenByCara = () =>
        asMember(cara, async (sql) => ({
          entry: (await sql`select id from public.entries where id = ${entry}`).length,
          comments: (await sql`select id from public.safe_space_comments where share_id = ${shared.id}`).length,
        }));
      expect(await seenByCara()).toEqual({ entry: 1, comments: 1 });

      // Bob edits it himself, as a signed-in member (asMember rolls back, so the edit is
      // then made for real as the admin).
      await asMember(bob, async (sql) => {
        await sql`update public.entries set body = 'A second thought' where id = ${entry}`;
        const [row] = await sql`select status from public.safe_space_entries where id = ${shared.id}`;
        expect(row.status).toBe("pending");
      });
      await admin`update public.entries set body = 'A second thought' where id = ${entry}`;
      expect(await seenByCara()).toEqual({ entry: 0, comments: 0 });

      await admin`update public.safe_space_entries set status = 'approved' where id = ${shared.id}`;
      expect(await seenByCara()).toEqual({ entry: 1, comments: 1 });
    });

    it("counts tags and a new mood as edits, but not removing a mood or other columns", async () => {
      const spaceId = await seedSpace(alice, [bob], { require_approval: true });
      const [calm, sad] = await admin`select id from public.mood_colors where user_id = ${bob} order by position limit 2`;
      const entry = await seedEntry(bob, { mood_color_id: calm.id });
      const shared = await share(spaceId, bob, entry);
      const approve = () => admin`update public.safe_space_entries set status = 'approved' where id = ${shared.id}`;
      const status = async () => (await admin`select status from public.safe_space_entries where id = ${shared.id}`)[0].status;

      for (const change of [
        () => admin`update public.entries set tags = '{hope}' where id = ${entry}`,
        () => admin`update public.entries set mood_color_id = ${sad.id} where id = ${entry}`,
      ]) {
        await approve();
        await change();
        expect(await status()).toBe("pending");
      }

      await approve();
      await admin`update public.entries set mood_color_id = null where id = ${entry}`;
      await admin`update public.entries set local_date = '2026-12-20' where id = ${entry}`;
      expect(await status()).toBe("approved");

      // Deleting the mood from the palette clears it from the entry without a new review.
      const [hopeful] = await admin`insert into public.mood_colors (user_id, label, color) values (${bob}, 'Hopeful', '#AABBCC') returning id`;
      await admin`update public.entries set mood_color_id = ${hopeful.id} where id = ${entry}`;
      await approve();
      await admin`delete from public.mood_colors where id = ${hopeful.id}`;
      expect(await status()).toBe("approved");
    });

    it("leaves rejected entries rejected when edited, and removes an entry edited and deleted at once", async () => {
      const spaceId = await seedSpace(alice, [bob], { require_approval: true });
      const rejectedEntry = await seedEntry(bob);
      const rejected = await share(spaceId, bob, rejectedEntry);
      await admin`update public.safe_space_entries set status = 'rejected' where id = ${rejected.id}`;
      await admin`update public.entries set body = 'Second try' where id = ${rejectedEntry}`;
      const [row] = await admin`select status from public.safe_space_entries where id = ${rejected.id}`;
      expect(row.status).toBe("rejected");

      const goneEntry = await seedEntry(bob);
      const gone = await share(spaceId, bob, goneEntry);
      await admin`update public.safe_space_entries set status = 'approved' where id = ${gone.id}`;
      await admin`update public.entries set body = 'Never mind', deleted_at = now() where id = ${goneEntry}`;
      expect(await admin`select id from public.safe_space_entries where id = ${gone.id}`).toHaveLength(0);
    });

    it("approves pending entries when approval is turned off", async () => {
      const spaceId = await seedSpace(alice, [bob], { require_approval: true });
      const pending = await share(spaceId, bob, await seedEntry(bob));
      expect(pending.status).toBe("pending");
      await admin`update public.safe_spaces set require_approval = false where id = ${spaceId}`;
      const [row] = await admin`select status from public.safe_space_entries where id = ${pending.id}`;
      expect(row.status).toBe("approved");
    });

    it("approves a new owner's pending entries, and their later edits don't wait", async () => {
      const spaceId = await seedSpace(alice, [bob, cara], { require_approval: true });
      const entry = await seedEntry(bob);
      const caras = await share(spaceId, cara, await seedEntry(cara));
      const bobs = await share(spaceId, bob, entry);
      await admin`delete from public.safe_space_members where space_id = ${spaceId} and user_id = ${alice}`;

      const statuses = async () =>
        Object.fromEntries(
          (await admin`select id, status from public.safe_space_entries where space_id = ${spaceId}`).map((r) => [r.id, r.status]),
        );
      expect(await statuses()).toEqual({ [bobs.id]: "approved", [caras.id]: "pending" });

      await admin`update public.entries set body = 'Now I run this space' where id = ${entry}`;
      expect((await statuses())[bobs.id]).toBe("approved");
    });

    it("removes a member's entries and comments when they leave", async () => {
      const spaceId = await seedSpace(alice, [bob, cara]);
      const bobsShare = await share(spaceId, bob, await seedEntry(bob));
      const alicesShare = await share(spaceId, alice, await seedEntry(alice));
      await comment(alicesShare.id, spaceId, bob);
      await comment(bobsShare.id, spaceId, cara);

      await admin`delete from public.safe_space_members where space_id = ${spaceId} and user_id = ${bob}`;

      const shares = await admin`select id from public.safe_space_entries where space_id = ${spaceId}`;
      expect(ids(shares)).toEqual([alicesShare.id]);
      const comments = await admin`select id from public.safe_space_comments where space_id = ${spaceId}`;
      expect(comments).toHaveLength(0);
    });

    it("lets an entry carry only one of the author's own moods", async () => {
      const [bobsMood] = await admin`select id from public.mood_colors where user_id = ${bob} limit 1`;
      const [alicesMood] = await admin`select id from public.mood_colors where user_id = ${alice} limit 1`;
      await expect(seedEntry(bob, { mood_color_id: bobsMood.id })).resolves.toBeTypeOf("string");
      await expect(seedEntry(bob, { mood_color_id: alicesMood.id })).rejects.toMatchObject({ code: "23503" });

      // Removing the mood from the palette clears it from the entry, and keeps the entry.
      const mood = await admin`insert into public.mood_colors (user_id, label, color) values (${bob}, 'Hopeful', '#AABBCC') returning id`;
      const entry = await seedEntry(bob, { mood_color_id: mood[0].id });
      await admin`delete from public.mood_colors where id = ${mood[0].id}`;
      const [row] = await admin`select user_id, mood_color_id from public.entries where id = ${entry}`;
      expect(row).toEqual({ user_id: bob, mood_color_id: null });
    });
  });

  describe("comments", () => {
    it("are allowed only on approved entries, with one level of replies", async () => {
      const spaceId = await seedSpace(alice, [bob], { require_approval: true });
      const pending = await share(spaceId, bob, await seedEntry(bob));
      await expect(comment(pending.id, spaceId, alice)).rejects.toMatchObject({
        code: "23514",
        constraint_name: "ck_safe_space_comments_approved",
      });

      const approved = await share(spaceId, alice, await seedEntry(alice));
      const top = await comment(approved.id, spaceId, bob);
      const reply = await comment(approved.id, spaceId, alice, top);
      await expect(comment(approved.id, spaceId, bob, reply)).rejects.toMatchObject({
        code: "23514",
        constraint_name: "ck_safe_space_comments_one_level",
      });
    });

    it("lose their words when deleted", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      const shared = await share(spaceId, alice, await seedEntry(alice));
      const id = await comment(shared.id, spaceId, bob);
      // Hiding is not enough: deleting has to clear the text.
      await expect(
        admin`update public.safe_space_comments set deleted_at = now(), deleted_by = ${alice} where id = ${id}`,
      ).rejects.toMatchObject({ code: "23514", constraint_name: "ck_safe_space_comments_body_deleted" });
      await admin`update public.safe_space_comments set deleted_at = now(), deleted_by = ${alice}, body = null where id = ${id}`;
      const seen = await asMember(bob, (sql) => sql`select body from public.safe_space_comments where id = ${id}`);
      expect(seen).toEqual([{ body: null }]);
    });

    it("keep replies under the same shared entry, from members only", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      const first = await share(spaceId, alice, await seedEntry(alice));
      const second = await share(spaceId, bob, await seedEntry(bob));
      const top = await comment(first.id, spaceId, bob);
      await expect(comment(second.id, spaceId, alice, top)).rejects.toMatchObject({ code: "23503" });
      await expect(comment(first.id, spaceId, cara)).rejects.toMatchObject({ code: "23503" });
    });
  });

  describe("row level security", () => {
    it("shows a space, its members and its approved entries only to members", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      const entry = await seedEntry(alice, { title: "Shared with my space" });
      const shared = await share(spaceId, alice, entry);
      await comment(shared.id, spaceId, bob);

      const seen = async (userId: string) =>
        asMember(userId, async (sql) => ({
          spaces: (await sql`select id from public.safe_spaces where id = ${spaceId}`).length,
          members: (await sql`select user_id from public.safe_space_members where space_id = ${spaceId}`).length,
          shares: (await sql`select id from public.safe_space_entries where space_id = ${spaceId}`).length,
          comments: (await sql`select id from public.safe_space_comments where space_id = ${spaceId}`).length,
          entry: (await sql`select title from public.entries where id = ${entry}`).length,
        }));

      expect(await seen(bob)).toEqual({ spaces: 1, members: 2, shares: 1, comments: 1, entry: 1 });
      expect(await seen(cara)).toEqual({ spaces: 0, members: 0, shares: 0, comments: 0, entry: 0 });
    });

    it("shows a former member nothing once they leave", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      const entry = await seedEntry(alice);
      await share(spaceId, alice, entry);
      await admin`delete from public.safe_space_members where space_id = ${spaceId} and user_id = ${bob}`;
      const seen = await asMember(bob, async (sql) => ({
        spaces: (await sql`select id from public.safe_spaces where id = ${spaceId}`).length,
        shares: (await sql`select id from public.safe_space_entries where space_id = ${spaceId}`).length,
        entry: (await sql`select id from public.entries where id = ${entry}`).length,
      }));
      expect(seen).toEqual({ spaces: 0, shares: 0, entry: 0 });
    });

    it("shows pending and rejected entries only to their author and the owner", async () => {
      const spaceId = await seedSpace(alice, [bob, cara], { require_approval: true });
      const pendingEntry = await seedEntry(bob);
      const pending = await share(spaceId, bob, pendingEntry);
      const rejected = await share(spaceId, bob, await seedEntry(bob));
      await admin`update public.safe_space_entries set status = 'rejected' where id = ${rejected.id}`;

      const visible = (userId: string) =>
        asMember(userId, async (sql) => ({
          shares: ids(await sql`select id from public.safe_space_entries where space_id = ${spaceId}`).sort(),
          entry: (await sql`select id from public.entries where id = ${pendingEntry}`).length,
        }));
      const both = [pending.id, rejected.id].sort();

      expect(await visible(bob)).toEqual({ shares: both, entry: 1 });
      expect(await visible(alice)).toEqual({ shares: both, entry: 1 });
      expect(await visible(cara)).toEqual({ shares: [], entry: 0 });
    });

    it("stops showing an entry once it is deleted, and never shows the author's other entries", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      const sharedEntry = await seedEntry(alice);
      const privateEntry = await seedEntry(alice);
      await share(spaceId, alice, sharedEntry);

      const seen = () =>
        asMember(bob, async (sql) =>
          ids(await sql`select id from public.entries where id in (${sharedEntry}, ${privateEntry})`),
        );
      expect(await seen()).toEqual([sharedEntry]);
      await admin`update public.entries set deleted_at = now() where id = ${sharedEntry}`;
      expect(await seen()).toEqual([]);
    });

    it("shows invites only to the owner", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      await admin`insert into public.safe_space_invites (space_id, code) values (${spaceId}, ${randomUUID()})`;
      const count = (userId: string) =>
        asMember(userId, async (sql) => (await sql`select id from public.safe_space_invites where space_id = ${spaceId}`).length);
      expect(await count(alice)).toBe(1);
      expect(await count(bob)).toBe(0);
    });

    it("lets members write nothing directly: every change goes through the server", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      const shared = await share(spaceId, bob, await seedEntry(bob));
      const refused = (userId: string, query: (sql: postgres.TransactionSql) => Promise<unknown>) =>
        asMember(userId, (sql) => expect(query(sql)).rejects.toMatchObject({ code: "42501" }));

      await refused(alice, (sql) => sql`insert into public.safe_spaces (name) values ('Mine')`);
      await refused(alice, (sql) => sql`update public.safe_spaces set require_approval = true where id = ${spaceId}`);
      await refused(dan, (sql) => sql`insert into public.safe_space_members (space_id, user_id) values (${spaceId}, ${dan})`);
      await refused(bob, (sql) => sql`delete from public.safe_space_members where space_id = ${spaceId} and user_id = ${bob}`);
      await refused(alice, (sql) => sql`update public.safe_space_entries set status = 'rejected' where id = ${shared.id}`);
      await refused(bob, (sql) => sql`insert into public.safe_space_comments (share_id, space_id, author_id, body) values (${shared.id}, ${spaceId}, ${bob}, 'hi')`);
    });

    it("still lets a member soft-delete their own shared entry", async () => {
      const spaceId = await seedSpace(alice, [bob]);
      const entry = await seedEntry(bob);
      await share(spaceId, bob, entry);
      await asMember(bob, async (sql) => {
        const soft = await sql`update public.entries set deleted_at = now() where id = ${entry}`;
        expect(soft.count).toBe(1);
        const left = await sql`select id from public.safe_space_entries where entry_id = ${entry}`;
        expect(left).toHaveLength(0);
      });
    });

    it("gives signed-out visitors nothing", async () => {
      await admin
        .begin(async (sql) => {
          await sql`set local role anon`;
          await expect(sql`select id from public.safe_spaces`).rejects.toMatchObject({ code: "42501" });
          throw new Rollback();
        })
        .catch((e) => {
          if (!(e instanceof Rollback)) throw e;
        });
    });
  });
});
