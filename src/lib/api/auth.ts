import "server-only";
import { createClient } from "@/lib/supabase/server";
import { unauthorized } from "./errors";

export type AuthUser = {
  id: string;
  email: string | null;
};

/**
 * The first line of every protected route handler.
 * Verifies the session with Supabase Auth (getUser, not getSession) and throws
 * UNAUTHORIZED if no one is signed in. Pass the returned `id` to the service.
 */
export async function requireUser(): Promise<AuthUser> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) throw unauthorized();
  return { id: user.id, email: user.email ?? null };
}

/** For public pages: the signed-in member, or null for a guest (never throws). */
export async function getOptionalUser(): Promise<AuthUser | null> {
  try {
    return await requireUser();
  } catch {
    return null;
  }
}
