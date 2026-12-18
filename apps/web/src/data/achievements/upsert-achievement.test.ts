import { describe, expect, it, vi } from "vitest";
import {
  ACHIEVEMENT_KIND,
  ACHIEVEMENT_RULE_TYPE,
  MUTATION_ERROR_CODES,
} from "@sunschool/domain";

vi.mock("../school/school-enrollment-shared.server", () => ({
  assertAdminActor: vi.fn().mockResolvedValue(null),
}));
vi.mock("./achievement-feature.server", () => ({
  readFeaturesAchievementsEnabled: vi.fn().mockResolvedValue(true),
}));
vi.mock("@sunschool/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  writeAudit: vi.fn().mockResolvedValue(undefined),
}));

import { resolveMaxManualPoints, upsertAchievementInTransaction } from "./upsert-achievement";

const actorUserId = "55555555-5555-4555-8555-555555555555";
const organizationId = "33333333-3333-4333-8333-333333333333";
const achievementId = "88888888-8888-4888-8888-888888888888";

function buildTx(existing: Record<string, unknown>) {
  return {
    achievement: {
      findUnique: vi.fn().mockResolvedValue(existing),
      update: vi.fn().mockResolvedValue({}),
      create: vi.fn(),
    },
    achievementAward: { count: vi.fn().mockResolvedValue(0) },
    penalty: { count: vi.fn().mockResolvedValue(0) },
    achievementTier: { upsert: vi.fn().mockResolvedValue({}) },
  };
}

function rewardInput(ruleType: string, points: number) {
  return {
    achievementId,
    nameRu: "Имя",
    nameEn: "Name",
    category: "EFFORT",
    ruleType,
    metric: "metric",
    tiers: [{ tier: 1, length: 1, points }],
  };
}

const stored = (ruleType: string, maxManualPoints: number | null) => ({
  id: achievementId,
  kind: ACHIEVEMENT_KIND.REWARD,
  ruleType,
  metric: "metric",
  maxManualPoints,
});

describe("resolveMaxManualPoints (field absent)", () => {
  it("rejects tiers above the stored max for EVENT", () => {
    expect(resolveMaxManualPoints(undefined, ACHIEVEMENT_RULE_TYPE.EVENT, [{ points: 20 }], 15)).toEqual({
      ok: false,
    });
  });

  it("keeps the stored max when tiers fit", () => {
    expect(resolveMaxManualPoints(undefined, ACHIEVEMENT_RULE_TYPE.EVENT, [{ points: 10 }], 15)).toEqual({
      ok: true,
      value: undefined,
    });
  });

  it("clears the stored max when the rule type is not EVENT", () => {
    expect(resolveMaxManualPoints(undefined, "STREAK", [{ points: 20 }], 15)).toEqual({
      ok: true,
      value: null,
    });
  });
});

describe("upsertAchievementInTransaction maxManualPoints", () => {
  it("returns VALIDATION when max is omitted and tiers exceed the stored max", async () => {
    const tx = buildTx(stored(ACHIEVEMENT_RULE_TYPE.EVENT, 15));
    const result = await upsertAchievementInTransaction(
      tx as never,
      actorUserId,
      organizationId,
      rewardInput(ACHIEVEMENT_RULE_TYPE.EVENT, 20),
      ACHIEVEMENT_KIND.REWARD,
    );
    expect(result).toMatchObject({
      ok: false,
      code: MUTATION_ERROR_CODES.VALIDATION,
      fields: { maxManualPoints: "admin.achievements.max_points_invalid" },
    });
    expect(tx.achievement.update).not.toHaveBeenCalled();
  });

  it("clears the stored max when the type changes from EVENT and max is omitted", async () => {
    const tx = buildTx(stored(ACHIEVEMENT_RULE_TYPE.EVENT, 15));
    const result = await upsertAchievementInTransaction(
      tx as never,
      actorUserId,
      organizationId,
      rewardInput("STREAK", 20),
      ACHIEVEMENT_KIND.REWARD,
    );
    expect(result.ok).toBe(true);
    expect(tx.achievement.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ maxManualPoints: null }) }),
    );
  });
});
