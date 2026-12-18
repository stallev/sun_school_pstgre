import { getPrisma } from "@/lib/db.server";

/**
 * Public liveness probe: GET /api/health
 *
 * Deliberately excluded from the auth gate in `proxy.ts`: load balancers and
 * uptime monitors cannot carry a session. It is public by design and leaks no
 * details - the body is only `{"status":"ok"}` or `{"status":"unavailable"}`,
 * with no error message, stack, host, database name, version or timing. The
 * database check is a single `SELECT 1` bounded by a timeout; failures are
 * logged server-side (bounded, never the connection string).
 */

const CHECK_TIMEOUT_MS = 5_000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error("health check timed out")), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  }) as Promise<T>;
}

function safeDiagnostic(error: unknown): { name: string; code?: string; message: string } {
  if (!(error instanceof Error)) {
    return { name: "Unknown", message: String(error).slice(0, 200) };
  }
  const code = (error as NodeJS.ErrnoException).code;
  const message = error.message
    .replaceAll(/postgres(?:ql)?:\/\/\S+/gi, "postgres://***")
    .replaceAll(/\bpassword\s*=\s*\S+/gi, "password=***")
    .replaceAll(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  return { name: error.name, ...(code === undefined ? {} : { code }), message };
}

const noStore = { "cache-control": "no-store" } as const;

export async function GET(): Promise<Response> {
  try {
    const db = await withTimeout(getPrisma(), CHECK_TIMEOUT_MS);
    await withTimeout(db.$queryRaw`SELECT 1`, CHECK_TIMEOUT_MS);
    return Response.json({ status: "ok" }, { headers: noStore });
  } catch (error) {
    console.error("[health] database check failed", safeDiagnostic(error));
    return Response.json({ status: "unavailable" }, { status: 503, headers: noStore });
  }
}
