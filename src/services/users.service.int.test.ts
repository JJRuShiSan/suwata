import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppError } from "@/lib/api/errors";
import { getMe, isUsernameTaken, updateMe } from "./users.service";

/**
 * Integration test against the real database (npm run test:int).
 * Creates two throwaway auth users and deletes them afterwards; public.users rows
 * are created by the signup trigger and removed by the cascade.
 */

const admin = postgres(process.env.DIRECT_URL!, { max: 1 });
const suffix = randomUUID().slice(0, 8);
const alice = { id: randomUUID(), username: `it_alice_${suffix}` };
const bob = { id: randomUUID(), username: `it_bob_${suffix}` };

async function createAuthUser(id: string, meta: Record<string, string>) {
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`${id}@test.invalid`}, ${admin.json(meta)}, now(), now())`;
}

beforeAll(async () => {
  await createAuthUser(alice.id, { username: alice.username, display_name: "Alice", timezone: "Asia/Manila" });
  await createAuthUser(bob.id, { username: bob.username });
});

afterAll(async () => {
  await admin`delete from auth.users where id in (${alice.id}, ${bob.id})`;
  await admin.end();
});

describe("users.service (database)", () => {
  it("getMe returns the profile created by the signup trigger", async () => {
    const me = await getMe(alice.id);
    expect(me).toMatchObject({ id: alice.id, username: alice.username, displayName: "Alice", timezone: "Asia/Manila" });
    expect(() => new Date(me.createdAt).toISOString()).not.toThrow();
  });

  it("getMe throws NOT_FOUND for an unknown user", async () => {
    await expect(getMe(randomUUID())).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("updateMe changes only the given fields", async () => {
    const me = await updateMe(alice.id, { bio: "Hello", timezone: "America/New_York" });
    expect(me).toMatchObject({ bio: "Hello", timezone: "America/New_York", displayName: "Alice", username: alice.username });
  });

  it("updateMe clears a field with null", async () => {
    expect((await updateMe(alice.id, { bio: null })).bio).toBeNull();
  });

  it("isUsernameTaken is case-insensitive and can exclude the member", async () => {
    expect(await isUsernameTaken(bob.username.toUpperCase())).toBe(true);
    expect(await isUsernameTaken(bob.username, bob.id)).toBe(false);
  });

  it("rejects taking another member's username, in any case", async () => {
    const err = await updateMe(alice.id, { username: bob.username.toUpperCase() }).catch((e) => e);
    expect(err).toBeInstanceOf(AppError);
    expect(err).toMatchObject({ code: "VALIDATION_ERROR", fields: { username: ["That username is taken."] } });
  });

  it("lets a member change the case of their own username", async () => {
    const upper = alice.username.toUpperCase();
    expect((await updateMe(alice.id, { username: upper })).username).toBe(upper);
  });

  it("never touches another member's row", async () => {
    await updateMe(alice.id, { displayName: "Alice Again" });
    expect((await getMe(bob.id)).displayName).toBeNull();
  });
});
