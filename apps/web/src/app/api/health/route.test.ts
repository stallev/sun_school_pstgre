import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getPrisma = vi.fn();

vi.mock("@/lib/db.server", () => ({ getPrisma }));

describe("GET /api/health", () => {
  beforeEach(() => {
    vi.resetModules();
    getPrisma.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns ok when the database answers", async () => {
    const queryRaw = vi.fn().mockResolvedValue([{ "?column?": 1 }]);
    getPrisma.mockResolvedValue({ $queryRaw: queryRaw });

    const { GET } = await import("./route");
    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(queryRaw).toHaveBeenCalledOnce();
  });

  it("returns 503 without details when the database fails", async () => {
    const failure = new Error(
      "Connection terminated due to connection timeout at postgresql://user:secret@host.example/db",
    );
    getPrisma.mockResolvedValue({ $queryRaw: vi.fn().mockRejectedValue(failure) });
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);

    const { GET } = await import("./route");
    const response = await GET();

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ status: "unavailable" });
    expect(response.headers.get("cache-control")).toBe("no-store");
    // The body never carries the error, and the server log is redacted.
    const serializedLog = JSON.stringify(logged.mock.calls);
    expect(serializedLog).not.toContain("secret");
    expect(serializedLog).not.toContain("postgresql://");
    expect(serializedLog).toContain("Connection terminated due to connection timeout");
  });
});
