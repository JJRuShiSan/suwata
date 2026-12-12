import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getServerEnv } from "@/lib/env";
import * as schema from "./schema";

/**
 * Drizzle client. Imported by src/services only.
 *
 * Connects through the Supabase transaction pooler (DATABASE_URL), which does not
 * support prepared statements, hence `prepare: false`. In dev the client is cached
 * on globalThis so hot reloads do not open a new pool each time.
 */
const globalForDb = globalThis as unknown as { suwataPg?: ReturnType<typeof postgres> };

const client = globalForDb.suwataPg ?? postgres(getServerEnv().DATABASE_URL, { prepare: false });
if (process.env.NODE_ENV !== "production") globalForDb.suwataPg = client;

export const db = drizzle(client, { schema });
export type Db = typeof db;
