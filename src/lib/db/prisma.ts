import path from "path";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

export function resolveSqliteFilePath(databaseUrl?: string): string {
  const raw = databaseUrl ?? process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  const withoutPrefix = raw.startsWith("file:") ? raw.slice("file:".length) : raw;
  return path.isAbsolute(withoutPrefix)
    ? withoutPrefix
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), withoutPrefix);
}

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  const filePath = resolveSqliteFilePath(databaseUrl);
  const adapter = new PrismaBetterSqlite3({ url: filePath });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaUrl?: string;
};

export function getPrisma(): PrismaClient {
  const currentUrl = resolveSqliteFilePath();
  if (!globalForPrisma.prisma || globalForPrisma.prismaUrl !== currentUrl) {
    globalForPrisma.prisma = createPrismaClient(currentUrl);
    globalForPrisma.prismaUrl = currentUrl;
  }
  return globalForPrisma.prisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma();
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
