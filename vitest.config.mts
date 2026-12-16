import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  "server-only": fileURLToPath(new URL("./src/test/server-only.ts", import.meta.url)),
};

// `npm run test`     → fast unit tests, no network.
// `npm run test:int` → *.int.test.ts against the database in .env (creates and removes test users).
export default defineConfig(({ mode }) => {
  const integration = mode === "integration";
  return {
    resolve: { alias },
    // tsconfig keeps JSX for Next.js to compile; tests compile it themselves.
    oxc: { jsx: { runtime: "automatic" } },
    test: {
      environment: "node",
      include: integration ? ["src/**/*.int.test.ts"] : ["src/**/*.test.ts"],
      exclude: integration ? ["node_modules/**"] : ["src/**/*.int.test.ts", "node_modules/**"],
      setupFiles: integration ? ["./src/test/load-env.ts"] : [],
      fileParallelism: !integration,
      testTimeout: integration ? 30_000 : 5_000,
    },
  };
});
