import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * Turns what the member typed into the email Supabase Auth signs in with.
 * An email is returned as is; a username is looked up (case-insensitive).
 * Returns null for an unknown username. The email never reaches the browser.
 */
export async function resolveSignInEmail(identifier: string): Promise<string | null> {
  const value = identifier.trim();
  if (value.includes("@")) return value;

  const rows = await db.execute<{ email: string | null }>(sql`
    select a.email
    from public.users u
    join auth.users a on a.id = u.id
    where lower(u.username) = lower(${value})
    limit 1
  `);
  return rows[0]?.email ?? null;
}
