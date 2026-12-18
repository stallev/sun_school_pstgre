import "server-only";
import { assertDbEnvironment, createPrismaClient, type PrismaClient } from "@sunschool/db";
import { getServerEnv } from "@/lib/env.server";

/**
 * The application's PrismaClient (pooled DATABASE_URL, PKG: only `packages/db` talks to Prisma, the
 * app gets the client from here). The environment guard (INV-24) runs before a client is returned
 * to callers: an `APP_ENV` / database-marker mismatch aborts, nothing is written.
 */
let prismaPromise: Promise<PrismaClient> | undefined;

export function isRetryablePrismaConnectionError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.message.includes("timeout exceeded when trying to connect")) return true;
  const code = (error as NodeJS.ErrnoException).code;
  return code === "ECONNRESET";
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
