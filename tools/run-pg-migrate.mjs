// Runs node-pg-migrate against DIRECT_URL from .env.
// Usage: node tools/run-pg-migrate.mjs <up|down|create> [args...]
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { config } from "dotenv";

config({ quiet: true });

const [command = "up", ...rest] = process.argv.slice(2);

if (command !== "create" && !process.env.DIRECT_URL) {
  console.error("DIRECT_URL is not set. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const require = createRequire(import.meta.url);
const bin = require.resolve("node-pg-migrate/bin/node-pg-migrate");

const args =
  command === "create"
    ? [bin, "create", ...rest, "--migrations-dir", "db/migrations", "--migration-file-language", "js"]
    : [
        bin,
        command,
        ...rest,
        "--migrations-dir", "db/migrations",
        "--database-url-var", "DIRECT_URL",
        "--migrations-table", "pgmigrations",
        "--check-order",
      ];

const result = spawnSync(process.execPath, args, { stdio: "inherit", env: process.env });
process.exit(result.status ?? 1);
