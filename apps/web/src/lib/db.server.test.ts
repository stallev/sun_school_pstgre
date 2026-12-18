import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const createPrismaClient = vi.fn();
const assertDbEnvironment = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@sunschool/db", () => ({
  createPrismaClient,
  assertDbEnvironment,
}));
vi.mock("@/lib/env.server", () => ({
  getServerEnv: () => ({
    DATABASE_URL: "postgresql://u:p@ep-test-pooler.us-east-2.aws.neon.tech/db",
    APP_ENV: "dev",
  }),
}));

describe("isRetryablePrismaConnectionError", () => {
  afterEach(() => {
    vi.resetModules();
  });

  it("matches pg-pool connect timeout message", async () => {
    const { isRetryablePrismaConnectionError } = await import("./db.server");
    expect(
      isRetryablePrismaConnectionError(new Error("timeout exceeded when trying to connect")),
    ).toBe(true);
  });

  it("matches ECONNRESET", async () => {
    const { isRetryablePrismaConnectionError } = await import("./db.server");
    const error = new Error("read ECONNRESET") as NodeJS.ErrnoException;
    error.code = "ECONNRESET";
    expect(isRetryablePrismaConnectionError(error)).toBe(true);
  });

  it("matches the observed production pool timeout and related transient failures", async () => {
    const { isRetryablePrismaConnectionError } = await import("./db.server");
    expect(
      isRetryablePrismaConnectionError(new Error("Connection terminated due to connection timeout")),
    ).toBe(true);
    expect(
      isRetryablePrismaConnectionError(new Error("Connection terminated unexpectedly")),
    ).toBe(true);
    expect(
      isRetryablePrismaConnectionError(
        new Error("Timed out fetching a new connection from the connection pool"),
      ),
    ).toBe(true);
    const prismaTimeout = new Error("connect ETIMEDOUT") as NodeJS.ErrnoException;
    prismaTimeout.code = "ETIMEDOUT";
    expect(isRetryablePrismaConnectionError(prismaTimeout)).toBe(true);
    const closed = new Error("Server closed the connection") as NodeJS.ErrnoException;
    closed.code = "P1017";
    expect(isRetryablePrismaConnectionError(closed)).toBe(true);
  });

  it("does not retry authentication or missing-database failures", async () => {
    const { isRetryablePrismaConnectionError } = await import("./db.server");
    const auth = new Error("Authentication failed") as NodeJS.ErrnoException;
    auth.code = "P1000";
    expect(isRetryablePrismaConnectionError(auth)).toBe(false);
    const missing = new Error("Database does not exist") as NodeJS.ErrnoException;
    missing.code = "P1003";
    expect(isRetryablePrismaConnectionError(missing)).toBe(false);
  });

  it("ignores unrelated errors", async () => {
    const { isRetryablePrismaConnectionError } = await import("./db.server");
    expect(isRetryablePrismaConnectionError(new Error("P2002"))).toBe(false);
  });
});

describe("getPrisma", () => {
  const timeoutError = new Error("timeout exceeded when trying to connect");
  const fakeClient = { $disconnect: vi.fn().mockResolvedValue(undefined) };

  beforeEach(() => {
    vi.resetModules();
    createPrismaClient.mockReset();
    assertDbEnvironment.mockReset();
    fakeClient.$disconnect.mockClear();
    createPrismaClient.mockReturnValue(fakeClient);
  });

  afterEach(() => {
    vi.resetModules();
  });

  it("parallel getPrisma calls share initialization and one retry", async () => {
    createPrismaClient.mockReturnValueOnce({ $disconnect: vi.fn().mockResolvedValue(undefined) });
    assertDbEnvironment.mockRejectedValueOnce(timeoutError).mockResolvedValueOnce(undefined);

    const { getPrisma } = await import("./db.server");
    const results = await Promise.all([getPrisma(), getPrisma(), getPrisma()]);
    expect(results).toEqual([fakeClient, fakeClient, fakeClient]);
    expect(createPrismaClient).toHaveBeenCalledTimes(2);
    expect(assertDbEnvironment).toHaveBeenCalledTimes(2);
  });

  it("recovers on the next request after both connection attempts fail", async () => {
    const firstClient = { $disconnect: vi.fn().mockResolvedValue(undefined) };
    const secondClient = { $disconnect: vi.fn().mockResolvedValue(undefined) };
    createPrismaClient.mockReturnValueOnce(firstClient).mockReturnValueOnce(secondClient);
    assertDbEnvironment
      .mockRejectedValueOnce(timeoutError)
      .mockRejectedValueOnce(timeoutError)
      .mockResolvedValueOnce(undefined);

    const { getPrisma } = await import("./db.server");
    await expect(getPrisma()).rejects.toThrow(timeoutError.message);
    expect(createPrismaClient).toHaveBeenCalledTimes(2);
    expect(assertDbEnvironment).toHaveBeenCalledTimes(2);

    await expect(getPrisma()).resolves.toBe(fakeClient);
    await expect(getPrisma()).resolves.toBe(fakeClient);
    expect(createPrismaClient).toHaveBeenCalledTimes(3);
    expect(assertDbEnvironment).toHaveBeenCalledTimes(3);
    expect(firstClient.$disconnect).toHaveBeenCalledOnce();
    expect(secondClient.$disconnect).toHaveBeenCalledOnce();
    expect(fakeClient.$disconnect).not.toHaveBeenCalled();
  });
});
