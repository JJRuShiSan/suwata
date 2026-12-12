import { config } from "dotenv";
import postgres from "postgres";

config({ quiet: true });

if (!process.env.DIRECT_URL || !process.env.DATABASE_URL) {
  throw new Error("Integration tests need DATABASE_URL and DIRECT_URL in .env");
}

// Sweep throwaway users left by an earlier run that crashed before its cleanup.
// Only touches *@test.invalid accounts older than 10 minutes, so parallel runs are safe.
const sql = postgres(process.env.DIRECT_URL, { max: 1 });
try {
  await sql`delete from auth.users where email like '%@test.invalid' and created_at < now() - interval '10 minutes'`;
} finally {
  await sql.end();
}
