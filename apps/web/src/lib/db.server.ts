import "server-only";
import { assertDbEnvironment, createPrismaClient, type PrismaClient } from "@sunschool/db";
import { getServerEnv } from "@/lib/env.server";

/**
 * The application's PrismaClient (pooled DATABASE_URL, PKG: only `packages/db` talks to Prisma, the
 * app gets the client from here). The environment guard (INV-24) runs before a client is returned
 * to callers: an `APP_ENV` / database-marker mismatch aborts, nothing is written.
 */
let prismaPromise: Promise<PrismaClient> | undefined;

/**
 * Transient pool/network failures worth one retry. The observed production
 * failure was `Connection terminated due to connection timeout` from pg-pool
 * during a cold start; the same family also surfaces as pool timeouts and
 * resets. Authentication or "database does not exist" errors are NOT retried.
 */
const RETRYABLE_MESSAGE_FRAGMENTS = [
  "timeout exceeded when trying to connect",
  "Connection terminated due to connection timeout",
  "Connection terminated unexpectedly",
  "Timed out fetching a new connection from the connection pool",
] as const;

const RETRYABLE_CODES: ReadonlySet<string> = new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
  "P1001", // can't reach the database server
  "P1002", // database server reached but timed out
  "P1017", // server closed the connection
]);

export function isRetryablePrismaConnectionError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (RETRYABLE_MESSAGE_FRAGMENTS.some((fragment) => error.message.includes(fragment))) {
    return true;
  }
  const code = (error as NodeJS.ErrnoException).code;
  return typeof code === "string" && RETRYABLE_CODES.has(code);
}

/** Safe, bounded diagnostic: never the connection string or a query value. */
function describeDbError(error: unknown): { name: string; code?: string; message: string } {
  if (!(error instanceof Error)) {
    return { name: "Unknown", message: String(error).slice(0, 200) };
  }
  const code = (error as NodeJS.ErrnoException).code;
  const message = error.message.replaceAll(/\s+/g, " ").trim().slice(0, 200);
  return { name: error.name, ...(code === undefined ? {} : { code }), message };
}

const connectPrisma = async (): Promise<PrismaClient> => {
  const env = getServerEnv();
  const db = createPrismaClient(env.DATABASE_URL);
  try {
    await assertDbEnvironment(db, env.APP_ENV, { allowMarkerWrite: false });
    return db;
  } catch (error) {
    // Close the failed client's pool and preserve the original initialization error.
    await db.$disconnect().catch(() => undefined);
    throw error;
  }
};

const connectWithAtMostOneRetry = async (): Promise<PrismaClient> => {
  try {
    return await connectPrisma();
  } catch (error) {
    if (!isRetryablePrismaConnectionError(error)) {
      throw error;
    }
    // Keep the digest-only client error diagnosable from the server logs.
    console.warn("[db] transient connection failure; retrying once", describeDbError(error));
    return connectPrisma();
  }
};

export function getPrisma(): Promise<PrismaClient> {
  // Share initialization and its single retry (ADR-019). Cache only a successful client.
  prismaPromise ??= connectWithAtMostOneRetry().catch((error: unknown) => {
    prismaPromise = undefined;
    throw error;
  });
  return prismaPromise;
}
