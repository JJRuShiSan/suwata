import { apiSuccess } from "@/lib/api/response";

/** Liveness check. Public, no auth, no database. */
export function GET() {
  return apiSuccess({ status: "ok" as const });
}
