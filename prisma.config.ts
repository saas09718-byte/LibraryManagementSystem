import "dotenv/config";
import path from "path";
import { defineConfig } from "prisma/config";

function resolveSqliteUrl(): string {
  const raw = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  if (!raw.startsWith("file:")) return raw;
  const filePart = raw.slice("file:".length);
  if (path.isAbsolute(filePart)) return raw;
  return `file:${path.resolve(process.cwd(), filePart)}`;
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: resolveSqliteUrl(),
  },
});
