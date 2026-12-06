import "server-only";

import { z } from "zod";
import {
  ACHIEVEMENT_RULE_TYPE,
  AUDIT_ACTION,
  AUDIT_ENTITY_TYPE,
  AUDIT_SOURCE,
  MUTATION_ERROR_CODES,
  type AchievementRuleType,
  type MutationResult,
} from "@sunschool/domain";
import { writeAudit, type PrismaClient } from "@sunschool/db";
import { mutationFromZodError } from "../access/map-zod-fields";
import { loadActorOrganizationId, lockPupilRow } from "../school/school-pupil-shared.server";
import { revalidateBricksCaches } from "../bricks/revalidate-bricks-cache";
import { readFeaturesAchievementsEnabled } from "./achievement-feature.server";
import { loadRevokeDecision, revokeDecisionToMutation } from "./achievement-mutate-access.server";

const revokeAwardInputSchema = z
  .object({
    awardId: z.string().uuid(),
    reason: z.string().trim().min(1, "teacher.achievements.reason_required"),
  })
  .strict();

const readEventOn = (snapshot: unknown): string | null => {
  if (typeof snapshot !== "object" || snapshot === null) return null;
  const value = (snapshot as { eventOn?: unknown }).eventOn;
  return typeof value === "string" ? value : null;
};

export type RevokeAwardSuccess = { awardId: string };

export async function revokeAward(
  db: PrismaClient,
  actorUserId: string,
  raw: unknown,
): Promise<MutationResult<RevokeAwardSuccess>> {
  const parsed = revokeAwardInputSchema.safeParse(raw);
  if (!parsed.success) return mutationFromZodError(parsed.error);

  const bricksInvalidation = { pupilId: null as string | null, yearId: null as string | null };

  const result: MutationResult<RevokeAwardSuccess> = await db.$transaction(async (tx) => {
    const organizationId = await loadActorOrganizationId(tx, actorUserId);
    if (!organizationId) {
      return { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" };
    }

    const flagOn = await readFeaturesAchievementsEnabled(tx);
    if (!flagOn) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.ACHIEVEMENT_FLAG_OFF,
        message: "admin.achievements.flag_off",
      };
    }

    const found = await tx.achievementAward.findFirst({
      where: {
        id: parsed.data.awardId,
        pupil: { organizationId },
      },
      select: {
        id: true,
        revokedAt: true,
        pupilId: true,
        academicYearId: true,
        source: true,
        awardedById: true,
        awardedAt: true,
        points: true,
        ruleSnapshot: true,
        achievement: { select: { ruleType: true } },
        academicYear: { select: { status: true } },
      },
    });

    // Serialize with other award/revoke writes of this pupil (contract section 9).
    if (found && !(await lockPupilRow(tx, found.pupilId))) {
      return { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" };
    }

    const decision = await loadRevokeDecision(
      tx,
      actorUserId,
      organizationId,
      found && {
        pupilId: found.pupilId,
        academicYearId: found.academicYearId,
        revokedAt: found.revokedAt,
        source: found.source,
        awardedById: found.awardedById,
        awardedAt: found.awardedAt,
        // DB column is a plain string; the catalog only stores `AchievementRuleType` values.
        ruleType: found.achievement.ruleType as AchievementRuleType,
        yearStatus: found.academicYear.status,
      },
      new Date(),
    );
    const denied = revokeDecisionToMutation(decision);
    if (denied || !found) {
      return (
        denied ?? { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" }
      );
    }

    const isEvent = found.achievement.ruleType === ACHIEVEMENT_RULE_TYPE.EVENT;
    const eventOn = readEventOn(found.ruleSnapshot);
    const revokedAt = new Date();
    // Conditional update: a concurrent revoke yields 0 rows (contract section 9). EVENT frees award_key.
    const updated = await tx.achievementAward.updateMany({
      where: { id: found.id, revokedAt: null },
      data: {
        revokedAt,
        revokedBy: actorUserId,
        revokedReason: parsed.data.reason,
        ...(isEvent ? { awardKey: null } : {}),
      },
    });
    if (updated.count === 0) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.ACHIEVEMENT_ALREADY_REVOKED,
        message: "teacher.achievements.already_revoked",
      };
    }
    const award = found;

    await writeAudit(tx, {
      actorUserId,
      source: AUDIT_SOURCE.USER,
      entityType: AUDIT_ENTITY_TYPE.ACHIEVEMENT_AWARD,
      entityId: award.id,
      action: AUDIT_ACTION.ACHIEVEMENT_REVOKED,
      newValue: {
        awardId: award.id,
        pupilId: award.pupilId,
        ...(isEvent ? { points: award.points, ...(eventOn ? { eventOn } : {}) } : {}),
      },
    });

    bricksInvalidation.pupilId = award.pupilId;
    bricksInvalidation.yearId = award.academicYearId;
    return { ok: true, data: { awardId: award.id } };
  });

  if (result.ok && bricksInvalidation.pupilId && bricksInvalidation.yearId) {
    revalidateBricksCaches(bricksInvalidation.pupilId, bricksInvalidation.yearId);
  }
  return result;
}
