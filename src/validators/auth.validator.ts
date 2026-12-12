import { z } from "zod";
import { usernameSchema } from "./users.validator";

/** Sign-in form. `identifier` is an email address or a username. */
export const signInSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your email or username."),
  password: z.string().min(1, "Enter your password."),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

/** Sign-up form. The time zone comes from the browser and is checked by the database trigger. */
export const signUpSchema = z.object({
  email: z.string().trim().min(1, "Enter your email address.").pipe(z.email("Enter a valid email address.")),
  username: z.string().trim().min(1, "Choose a username.").pipe(usernameSchema),
  password: z
    .string()
    .min(1, { message: "Choose a password.", abort: true })
    .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
    .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`),
});

export type SignUpInput = z.infer<typeof signUpSchema>;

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
