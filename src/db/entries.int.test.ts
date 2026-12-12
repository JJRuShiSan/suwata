import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * The entries table's own rules (npm run test:int), checked in the database itself:
 * constraints, and row level security as a signed-in member sees it.
 * Creates two throwaway auth users and deletes them (entries go with the cascade).
 */

const admin = postgres(process.env.DIRECT_URL!, { max: 1, onnotice: () => {} });
const alice = randomUUID();
const bob = randomUUID();

async function createAuthUser(id: string) {
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.invalid`}, '{}'::jsonb, now(), now())`;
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
class Rollback extends Error {}

/** Inserts an entry as the admin (bypasses RLS) and returns its id. */
async function seedEntry(userId: string, extra: Record<string, unknown> = {}) {
  const [row] = await admin`
    insert into public.entries ${admin({ user_id: userId, client_id: randomUUID(), local_date: "2026-12-13", ...extra })}
    returning id`;
  return row.id as string;
}

beforeAll(async () => {
  await createAuthUser(alice);
  await createAuthUser(bob);
});

afterAll(async () => {
  await admin`delete from auth.users where id in (${alice}, ${bob})`;
  await admin.end();
});

describe("entries table (database)", () => {
  it("starts an entry as a private draft", async () => {
    const id = await seedEntry(alice);
    const [row] = await admin`select status, visibility, shared_at, tags, body from public.entries where id = ${id}`;
    expect(row).toEqual({ status: "draft", visibility: "private", shared_at: null, tags: [], body: "" });
  });

  it("inserts the same client_id only once per member", async () => {
    const clientId = randomUUID();
    await seedEntry(alice, { client_id: clientId });
    await expect(seedEntry(alice, { client_id: clientId })).rejects.toMatchObject({ code: "23505" });
    await expect(seedEntry(bob, { client_id: clientId })).resolves.toBeTypeOf("string");
  });

  it("keeps shared_at in step with visibility, and only shares finished entries", async () => {
    const violates = (extra: Record<string, unknown>) =>
      expect(seedEntry(alice, extra)).rejects.toMatchObject({ code: "23514" });
    await violates({ status: "published", visibility: "community" });
    await violates({ status: "published", shared_at: new Date() });
    await violates({ status: "draft", visibility: "community", shared_at: new Date() });
    await expect(
      seedEntry(alice, { status: "published", visibility: "community", shared_at: new Date() }),
    ).resolves.toBeTypeOf("string");
  });

  it("limits title, body and tags", async () => {
    const violates = (extra: Record<string, unknown>) =>
      expect(seedEntry(alice, extra)).rejects.toMatchObject({ code: "23514" });
    await violates({ title: "" });
    await violates({ title: "x".repeat(151) });
    await violates({ body: "x".repeat(50001) });
    await violates({ tags: Array.from({ length: 11 }, (_, i) => `t${i}`) });
  });

  it("lets a member see only their own entries, shared or not", async () => {
    const mine = await seedEntry(alice);
    const bobsShared = await seedEntry(bob, { status: "published", visibility: "community", shared_at: new Date() });
    const ids = await asMember(alice, (sql) => sql`select id from public.entries`);
    const seen = ids.map((r) => r.id);
    expect(seen).toContain(mine);
    expect(seen).not.toContain(bobsShared);
  });

  it("lets a member write their own entries but not someone else's", async () => {
    const bobs = await seedEntry(bob);

    await asMember(alice, async (sql) => {
      // Insert as themself: allowed. As someone else: refused.
      await sql`insert into public.entries (user_id, client_id, local_date) values (${alice}, ${randomUUID()}, '2026-12-13')`;
      await expect(
        sql`insert into public.entries (user_id, client_id, local_date) values (${bob}, ${randomUUID()}, '2026-12-13')`,
      ).rejects.toMatchObject({ code: "42501" });
    });

    // Updating Bob's entry touches no rows.
    const updated = await asMember(alice, (sql) => sql`update public.entries set title = 'mine now' where id = ${bobs}`);
    expect(updated.count).toBe(0);
  });

  it("lets a member soft-delete their own entry, but not hard-delete or move it", async () => {
    const id = await seedEntry(alice);
    await asMember(alice, async (sql) => {
      const soft = await sql`update public.entries set deleted_at = now() where id = ${id}`;
      expect(soft.count).toBe(1);
    });
    await asMember(alice, async (sql) => {
      await expect(sql`delete from public.entries where id = ${id}`).rejects.toMatchObject({ code: "42501" });
    });
    await asMember(alice, async (sql) => {
      await expect(sql`update public.entries set user_id = ${bob} where id = ${id}`).rejects.toMatchObject({
        code: "42501",
      });
    });
  });

  it("gives signed-out visitors nothing", async () => {
    await seedEntry(alice);
    await admin
      .begin(async (sql) => {
        await sql`set local role anon`;
        await expect(sql`select id from public.entries`).rejects.toMatchObject({ code: "42501" });
        throw new Rollback();
      })
      .catch((e) => {
        if (!(e instanceof Rollback)) throw e;
      });
  });
});
