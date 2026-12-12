import { z } from "zod";

/** Sign-in form. `identifier` is an email address or a username. */
export const signInSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or username."),
  password: z.string().min(1, "Enter your password."),
});

export type SignInInput = z.infer<typeof signInSchema>;

/**
 * Where to go after signing in. Only same-site paths are allowed, so a crafted
 * ?next=https://evil.example link cannot bounce members off the site.
 */
export function safeNextPath(value: unknown, fallback = "/home"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (value.startsWith("/login") || value.startsWith("/signup") || value.startsWith("/api/")) return fallback;
  return value;
}
