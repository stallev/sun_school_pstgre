import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ACADEMIC_YEAR_STATUS,
  ACCOUNT_STATUS,
  ACHIEVEMENT_RULE_TYPE,
  AWARD_SOURCE,
  MUTATION_ERROR_CODES,
  USER_ROLE,
  type UserRole,
} from "@sunschool/domain";
import { revokeAward } from "./revoke-award";

const writeAuditMock = vi.hoisted(() => vi.fn());
const revalidateMock = vi.hoisted(() => vi.fn());
const flagMock = vi.hoisted(() => vi.fn());

vi.mock("@sunschool/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  writeAudit: writeAuditMock,
}));
vi.mock("../school/school-pupil-shared.server", () => ({
  loadActorOrganizationId: vi.fn().mockResolvedValue("org"),
  lockPupilRow: vi.fn().mockResolvedValue(true),
}));
vi.mock("./achievement-feature.server", () => ({ readFeaturesAchievementsEnabled: flagMock }));
vi.mock("../bricks/revalidate-bricks-cache", () => ({ revalidateBricksCaches: revalidateMock }));

const actorUserId = "55555555-5555-4555-8555-555555555555";
const otherUserId = "66666666-6666-4666-8666-666666666666";
const awardId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const pupilId = "22222222-2222-4222-8222-222222222222";
const yearId = "11111111-1111-4111-8111-111111111111";
const DAY_MS = 24 * 60 * 60 * 1000;

type AwardOverrides = Partial<{
  revokedAt: Date | null;
  source: string;
  awardedById: string | null;
  awardedAt: Date;
  ruleType: string;
  yearStatus: string;
}>;

const buildDb = (options: {
  roles: UserRole[];
  award?: AwardOverrides | null;
  teaches?: boolean;
  updatedCount?: number;
}) => {
  const award =
    options.award === null
      ? null
      : {
          id: awardId,
          pupilId,
          academicYearId: yearId,
          revokedAt: null,
          source: AWARD_SOURCE.MANUAL,
          awardedById: actorUserId,
          awardedAt: new Date(Date.now() - DAY_MS),
          points: 6,
          ruleSnapshot: { eventOn: "2026-12-06" },
          achievement: { ruleType: options.award?.ruleType ?? ACHIEVEMENT_RULE_TYPE.EVENT },
          academicYear: { status: options.award?.yearStatus ?? ACADEMIC_YEAR_STATUS.ACTIVE },
          ...options.award,
        };
  const updateMany = vi.fn().mockResolvedValue({ count: options.updatedCount ?? 1 });
  const tx = {
    appUser: {
      findUnique: vi.fn().mockResolvedValue({
        id: actorUserId,
        status: ACCOUNT_STATUS.ACTIVE,
        roles: options.roles.map((role) => ({ role })),
      }),
    },
    teacherAssignment: {
      findFirst: vi.fn().mockResolvedValue(options.teaches === false ? null : { id: "ta" }),
    },
    achievementAward: { findFirst: vi.fn().mockResolvedValue(award), updateMany },
  };
  const db = { $transaction: vi.fn(async (fn: (inner: typeof tx) => Promise<unknown>) => fn(tx)) };
  return { db, updateMany };
};

const run = (db: unknown) => revokeAward(db as never, actorUserId, { awardId, reason: "Ошибка выдачи" });

describe("revokeAward", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    flagMock.mockResolvedValue(true);
  });

  it("returns ACHIEVEMENT_FLAG_OFF when features.achievements is disabled", async () => {
    flagMock.mockResolvedValue(false);
    const { db, updateMany } = buildDb({ roles: [USER_ROLE.ADMIN] });

    expect(await run(db)).toEqual({
      ok: false,
      code: MUTATION_ERROR_CODES.ACHIEVEMENT_FLAG_OFF,
      message: "admin.achievements.flag_off",
    });
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("lets a teacher revoke their own recent event award and frees award_key", async () => {
    const { db, updateMany } = buildDb({ roles: [USER_ROLE.TEACHER] });

    const result = await run(db);

    expect(result).toEqual({ ok: true, data: { awardId } });
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: awardId, revokedAt: null },
      data: expect.objectContaining({ awardKey: null, revokedBy: actorUserId }),
    });
    expect(writeAuditMock).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        newValue: { awardId, pupilId, points: 6, eventOn: "2026-12-06" },
      }),
    );
  });

  it("allows a teacher just inside 7 days and denies just past it", async () => {
    const inside = buildDb({
      roles: [USER_ROLE.TEACHER],
      award: { awardedAt: new Date(Date.now() - 7 * DAY_MS + 60_000) },
    });
    expect((await run(inside.db)).ok).toBe(true);

    const past = buildDb({
      roles: [USER_ROLE.TEACHER],
      award: { awardedAt: new Date(Date.now() - 7 * DAY_MS - 60_000) },
    });
    expect(await run(past.db)).toMatchObject({
      ok: false,
      code: MUTATION_ERROR_CODES.ACHIEVEMENT_REVOKE_WINDOW_EXPIRED,
      message: "teacher.achievements.revoke_window_expired",
    });
    expect(past.updateMany).not.toHaveBeenCalled();
  });

  it("denies a teacher revoking another author's or a non-event award", async () => {
    const foreign = buildDb({ roles: [USER_ROLE.TEACHER], award: { awardedById: otherUserId } });
    expect(await run(foreign.db)).toMatchObject({
      code: MUTATION_ERROR_CODES.ACHIEVEMENT_REVOKE_NOT_ALLOWED,
      message: "teacher.achievements.revoke_not_allowed",
    });

    const rule = buildDb({ roles: [USER_ROLE.TEACHER], award: { ruleType: ACHIEVEMENT_RULE_TYPE.ONCE } });
    expect(await run(rule.db)).toMatchObject({ code: MUTATION_ERROR_CODES.ACHIEVEMENT_REVOKE_NOT_ALLOWED });

    const auto = buildDb({ roles: [USER_ROLE.TEACHER], award: { source: AWARD_SOURCE.AUTO } });
    expect(await run(auto.db)).toMatchObject({ code: MUTATION_ERROR_CODES.ACHIEVEMENT_REVOKE_NOT_ALLOWED });
  });

  it("denies a teacher in a closed year", async () => {
    const { db } = buildDb({ roles: [USER_ROLE.TEACHER], award: { yearStatus: ACADEMIC_YEAR_STATUS.CLOSED } });
    expect(await run(db)).toMatchObject({
      code: MUTATION_ERROR_CODES.ACHIEVEMENT_YEAR_CLOSED,
      message: "teacher.achievements.year_closed",
    });
  });

  it("masks a foreign pupil and a missing award as NOT_FOUND", async () => {
    const foreign = buildDb({ roles: [USER_ROLE.TEACHER], teaches: false });
    expect(await run(foreign.db)).toMatchObject({ code: MUTATION_ERROR_CODES.NOT_FOUND });

    const missing = buildDb({ roles: [USER_ROLE.TEACHER], award: null });
    expect(await run(missing.db)).toMatchObject({ code: MUTATION_ERROR_CODES.NOT_FOUND });
  });

  it("reports an already revoked award, including a lost race in updateMany", async () => {
    const revoked = buildDb({ roles: [USER_ROLE.TEACHER], award: { revokedAt: new Date() } });
    expect(await run(revoked.db)).toMatchObject({ code: MUTATION_ERROR_CODES.ACHIEVEMENT_ALREADY_REVOKED });

    const race = buildDb({ roles: [USER_ROLE.TEACHER], updatedCount: 0 });
    expect(await run(race.db)).toMatchObject({ code: MUTATION_ERROR_CODES.ACHIEVEMENT_ALREADY_REVOKED });
    expect(writeAuditMock).not.toHaveBeenCalled();
  });

  it("lets admin revoke a rule award and keeps its award_key", async () => {
    const { db, updateMany } = buildDb({
      roles: [USER_ROLE.ADMIN],
      award: { ruleType: ACHIEVEMENT_RULE_TYPE.ONCE, awardedById: otherUserId, awardedAt: new Date(0) },
    });

    expect((await run(db)).ok).toBe(true);
    expect(updateMany.mock.calls[0]?.[0].data).not.toHaveProperty("awardKey");
  });
});
