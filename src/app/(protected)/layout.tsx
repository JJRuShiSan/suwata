import type { ReactNode } from "react";

/**
 * Pure passthrough. Auth is enforced by the middleware (src/lib/supabase/proxy.ts),
 * never here (README → Auth Model).
 */
export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return children;
}
