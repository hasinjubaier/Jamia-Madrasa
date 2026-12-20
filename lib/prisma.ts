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
    if (parsed.hostname.includes("-pooler") && !parsed.searchParams.has("pgbouncer")) {
      parsed.searchParams.set("pgbouncer", "true");
    }
    if (!parsed.searchParams.has("connect_timeout")) {
      parsed.searchParams.set("connect_timeout", "15");
    }
    if (!parsed.searchParams.has("pool_timeout")) {
      parsed.searchParams.set("pool_timeout", "45");
    }
    if (!parsed.searchParams.has("connection_limit")) {
      parsed.searchParams.set("connection_limit", "5");
    }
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
    transactionOptions: {
      maxWait: 15_000,
      timeout: 30_000,
    },
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

const TRANSIENT_DB_ERROR_CODES = new Set([
  "P1001",
  "P1017",
  "P2024",
  "ECONNRESET",
]);

const TRANSIENT_DB_MESSAGE_MARKERS = [
  "server has closed the connection",
  "can't reach database server",
  "econnreset",
  "connection was forcibly closed",
  "connectionreset",
  "timed out fetching a new connection",
  "10054",
  "p1001",
  "p1017",
  "p2024",
];

/**
 * Safely extracts Prisma / Node socket error codes without trusting arbitrary shapes.
 */
export function getPrismaErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== "object") return undefined;
  const rec = err as { code?: unknown; cause?: { code?: unknown } };
  if (typeof rec.code === "string" && rec.code.trim() !== "") {
    return rec.code.trim();
  }
  if (
    rec.cause &&
    typeof rec.cause === "object" &&
    typeof rec.cause.code === "string" &&
    rec.cause.code.trim() !== ""
  ) {
    return rec.cause.code.trim();
  }
  return undefined;
}

/**
 * Detects transient Neon serverless cold-start or stale-socket errors that are safe to retry.
 */
export function isTransientDbError(err: unknown): boolean {
  const code = getPrismaErrorCode(err);
  if (code && TRANSIENT_DB_ERROR_CODES.has(code.toUpperCase())) {
    return true;
  }

  const rawMessage =
    err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const lower = rawMessage.toLowerCase();
  return TRANSIENT_DB_MESSAGE_MARKERS.some((marker) => lower.includes(marker));
}

/**
 * Formats safe diagnostic metadata for server-side logs without exposing credentials or DATABASE_URL.
 */
export function formatSafeDbErrorLog(err: unknown): {
  code: string | null;
  name: string;
  message: string;
} {
  const code = getPrismaErrorCode(err) ?? null;
  const name = err instanceof Error ? err.name : "UnknownError";
  const rawMessage =
    err instanceof Error ? err.message : String(err ?? "Unknown database error");
  const redactedMessage = rawMessage
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[REDACTED_DB_URL]")
    .slice(0, 300);

  return { code, name, message: redactedMessage };
}

/**
 * Retries transient Neon cold-start / stale-socket failures cleanly after reconnecting.
 */
export async function withDbRetry<T>(
  fn: () => Promise<T>,
  retries = 1
): Promise<T> {
  const maxRetries = Number.isFinite(retries)
    ? Math.max(0, Math.floor(retries))
    : 1;
  let attempt = 0;

  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= maxRetries || !isTransientDbError(err)) {
        throw err;
      }
      attempt += 1;
      console.warn(
        `[Prisma] Transient DB error (code=${getPrismaErrorCode(err) ?? "UNKNOWN"}), calling prisma.$connect() and retrying (${attempt}/${maxRetries})...`
      );
      await prisma.$connect().catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }
}

export default prisma;
