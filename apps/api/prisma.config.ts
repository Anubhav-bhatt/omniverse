import { existsSync } from "node:fs";

import { defineConfig } from "prisma/config";

// Prisma ORM 7 no longer loads .env files. Load the local file when present; CI and containers
// provide real environment variables instead.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // `prisma generate` does not need a database, so the URL is only required by commands that
    // connect (migrate, status, reset). Those fail with a clear Prisma error when it is missing.
    url: process.env.DATABASE_URL ?? "",
  },
});
