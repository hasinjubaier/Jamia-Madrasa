import { PrismaClient } from "@prisma/client";

/**
 * Normalizes Neon PostgreSQL connection URLs for Prisma v6:
 * - Strips accidental unmatched surrounding quotes from `.env`
 * - Strips `channel_binding` query param unsupported by Prisma v6's engine
 */
function resolveSafeDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;

  const trimmed = raw.trim().replace(/^['"]+|['"]+$/g, "");
  try {
    const parsed = new URL(trimmed);
    parsed.searchParams.delete("channel_binding");
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

const safeDatabaseUrl = resolveSafeDatabaseUrl();

/**
 * Serverless-safe Prisma Client singleton for Neon PostgreSQL.
 * Prevents exhausting pooled connections during Next.js hot-reload in development.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(safeDatabaseUrl
      ? { datasources: { db: { url: safeDatabaseUrl } } }
      : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
