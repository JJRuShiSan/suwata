import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveSignInEmail } from "./auth.service";

const admin = postgres(process.env.DIRECT_URL!, { max: 1 });
const id = randomUUID();
const username = `it_auth_${id.slice(0, 8)}`;
const email = `${id}@test.invalid`;

beforeAll(async () => {
  await admin`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${email}, ${admin.json({ username })}, now(), now())`;
});

afterAll(async () => {
  await admin`delete from auth.users where id = ${id}`;
  await admin.end();
});

describe("auth.service resolveSignInEmail (database)", () => {
  it("returns an email unchanged", async () => {
    expect(await resolveSignInEmail("someone@example.com")).toBe("someone@example.com");
  });

  it("finds the email for a username, in any case", async () => {
    expect(await resolveSignInEmail(username)).toBe(email);
    expect(await resolveSignInEmail(username.toUpperCase())).toBe(email);
  });

  it("returns null for an unknown username", async () => {
    expect(await resolveSignInEmail(`nobody_${id.slice(0, 8)}`)).toBeNull();
  });
});
