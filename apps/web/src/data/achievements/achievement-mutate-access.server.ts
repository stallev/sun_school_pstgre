import "server-only";

import {
  ACADEMIC_YEAR_STATUS,
  ACCOUNT_STATUS,
  ACHIEVEMENT_RULE_TYPE,
  AWARD_SOURCE,
  MUTATION_ERROR_CODES,
  type AcademicYearStatus,
  type AchievementRuleType,
  type AwardSource,
  type MutationErr,
  type UserRole,
} from "@sunschool/domain";
import type { Prisma } from "@sunschool/db";
import {
  canAwardEventInGrade,
  canAwardManually,
  canCopyGroupAchievementPoints,
  canResolveAchievementSuggestion,
  canRevokeAward,
  canSetGroupAchievementMode,
  canSetGroupAchievementPoints,
  type RevokeDecision,
  type RevokeDenyReason,
} from "@sunschool/policy-server";

type Tx = Prisma.TransactionClient;

async function loadPolicySessionContext(tx: Tx, actorUserId: string) {
  const user = await tx.appUser.findUnique({
    where: { id: actorUserId },
    select: {
      id: true,
      status: true,
      roles: { select: { role: true } },
    },
  });
  if (!user) {
    return {
      userId: actorUserId,
      status: ACCOUNT_STATUS.DISABLED,
      roles: [] as UserRole[],
    };
  }
  return {
    userId: user.id,
    status: user.status,
    roles: user.roles.map((row) => row.role),
  };
}

function policyToMutation(decision: { allowed: boolean; reason?: string }): MutationErr {
  if (decision.reason === "YEAR_CLOSED") {
    return {
      ok: false,
      code: MUTATION_ERROR_CODES.ACHIEVEMENT_YEAR_CLOSED,
      message: "common.errors.year_closed",
    };
  }
  return {
    ok: false,
    code:
      decision.reason === "FORBIDDEN"
        ? MUTATION_ERROR_CODES.FORBIDDEN
        : MUTATION_ERROR_CODES.NOT_FOUND,
    message:
      decision.reason === "FORBIDDEN"
        ? "common.errors.forbidden"
        : "common.errors.not_found",
  };
}

/**
 * «Своя группа» for writes (bricks_ledger_contract §4): the actor is assigned, in that year, to a group
 * where the pupil has an enrollment of the same year. Past-year assignments give read access only.
 */
async function teacherTeachesPupilInYear(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  pupilId: string,
  academicYearId: string | undefined,
): Promise<boolean> {
  const yearId =
    academicYearId ??
    (
      await tx.academicYear.findFirst({
        where: { organizationId, status: ACADEMIC_YEAR_STATUS.ACTIVE },
        select: { id: true },
      })
    )?.id;
  if (!yearId) return false;

  const assignment = await tx.teacherAssignment.findFirst({
    where: {
      userId: actorUserId,
      academicYearId: yearId,
      grade: { organizationId, enrollments: { some: { pupilId, academicYearId: yearId } } },
    },
    select: { id: true },
  });
  return assignment !== null;
}

/** AZ-53 — award / penalty writes. `academicYearId` defaults to the active year. */
export async function assertAwardManuallyAccess(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  pupilId: string,
  academicYearId?: string,
): Promise<MutationErr | null> {
  const pupil = await tx.pupil.findFirst({
    where: { id: pupilId, organizationId },
    select: { id: true },
  });
  const teacherCanAccess = await teacherTeachesPupilInYear(
    tx,
    actorUserId,
    organizationId,
    pupilId,
    academicYearId,
  );

  const decision = canAwardManually(await loadPolicySessionContext(tx, actorUserId), {
    pupilExistsInOrganization: Boolean(pupil),
    teacherCanAccessPupil: teacherCanAccess,
  });

  if (!decision.allowed) return policyToMutation(decision);
  return null;
}

/**
 * AZ-53 / ADR-023 §4 п. 5 — EVENT award: a teacher must be assigned, in the pupil's year, to the group
 * the pupil was in on the event date; admin passes. Otherwise `NOT_FOUND`.
 */
export async function assertAwardEventGradeAccess(
  tx: Tx,
  actorUserId: string,
  gradeId: string,
  academicYearId: string,
): Promise<MutationErr | null> {
  const teacherAssigned = await loadTeacherAssigned(tx, actorUserId, gradeId, academicYearId);
  const decision = canAwardEventInGrade(await loadPolicySessionContext(tx, actorUserId), {
    teacherAssignedToEventGrade: teacherAssigned,
  });
  if (!decision.allowed) return policyToMutation(decision);
  return null;
}

export type RevokableAward = {
  pupilId: string;
  academicYearId: string;
  revokedAt: Date | null;
  source: AwardSource;
  awardedById: string | null;
  awardedAt: Date;
  ruleType: AchievementRuleType;
  yearStatus: AcademicYearStatus;
};

const REVOKE_DENY_MAPPING: Record<
  Exclude<RevokeDenyReason, "FORBIDDEN" | "NOT_FOUND">,
  { code: MutationErr["code"]; message: string }
> = {
  ALREADY_REVOKED: {
    code: MUTATION_ERROR_CODES.ACHIEVEMENT_ALREADY_REVOKED,
    message: "teacher.achievements.already_revoked",
  },
  REVOKE_NOT_ALLOWED: {
    code: MUTATION_ERROR_CODES.ACHIEVEMENT_REVOKE_NOT_ALLOWED,
    message: "teacher.achievements.revoke_not_allowed",
  },
  YEAR_CLOSED: {
    code: MUTATION_ERROR_CODES.ACHIEVEMENT_YEAR_CLOSED,
    message: "teacher.achievements.year_closed",
  },
  REVOKE_WINDOW_EXPIRED: {
    code: MUTATION_ERROR_CODES.ACHIEVEMENT_REVOKE_WINDOW_EXPIRED,
    message: "teacher.achievements.revoke_window_expired",
  },
};

/** Maps a revoke decision to a mutation error; `null` when allowed. */
export function revokeDecisionToMutation(decision: RevokeDecision): MutationErr | null {
  if (decision.allowed) return null;
  if (decision.reason === "FORBIDDEN" || decision.reason === "NOT_FOUND") {
    return policyToMutation(decision);
  }
  return { ok: false, ...REVOKE_DENY_MAPPING[decision.reason] };
}

/** Facts for `canRevokeAward`; `award` is `null` when the award is missing in the organization. */
export async function loadRevokeDecision(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  award: RevokableAward | null,
  now: Date,
): Promise<RevokeDecision> {
  const context = await loadPolicySessionContext(tx, actorUserId);
  const teaches =
    award !== null &&
    (await teacherTeachesPupilInYear(tx, actorUserId, organizationId, award.pupilId, award.academicYearId));
  return canRevokeAward(context, {
    awardExistsInOrganization: award !== null,
    teacherTeachesPupilInAwardYear: teaches,
    alreadyRevoked: award?.revokedAt != null,
    isManualEvent:
      award !== null &&
      award.source === AWARD_SOURCE.MANUAL &&
      award.ruleType === ACHIEVEMENT_RULE_TYPE.EVENT,
    awardedByActor: award?.awardedById === actorUserId,
    academicYearStatus: award?.yearStatus ?? "",
    awardedAt: award?.awardedAt ?? now,
    now,
  });
}

export async function assertSetGroupAchievementModeAccess(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  gradeId: string,
  academicYearId: string,
): Promise<MutationErr | null> {
  const grade = await tx.grade.findFirst({
    where: { id: gradeId, organizationId },
    select: { id: true },
  });
  const teacherAssigned =
    grade &&
    (await tx.teacherAssignment.findFirst({
      where: { userId: actorUserId, gradeId, academicYearId },
      select: { id: true },
    })) !== null;

  const decision = canSetGroupAchievementMode(await loadPolicySessionContext(tx, actorUserId), {
    gradeExistsInOrganization: Boolean(grade),
    teacherAssignedToGradeInYear: Boolean(teacherAssigned),
  });

  if (!decision.allowed) return policyToMutation(decision);
  return null;
}

async function loadTeacherAssigned(
  tx: Tx,
  actorUserId: string,
  gradeId: string,
  academicYearId: string,
): Promise<boolean> {
  const row = await tx.teacherAssignment.findFirst({
    where: { userId: actorUserId, gradeId, academicYearId },
    select: { id: true },
  });
  return row !== null;
}

export async function assertSetGroupAchievementPointsAccess(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  gradeId: string,
  academicYearId: string,
  academicYearStatus: string,
): Promise<MutationErr | null> {
  const grade = await tx.grade.findFirst({
    where: { id: gradeId, organizationId },
    select: { id: true },
  });
  const teacherAssigned = grade
    ? await loadTeacherAssigned(tx, actorUserId, gradeId, academicYearId)
    : false;

  const decision = canSetGroupAchievementPoints(await loadPolicySessionContext(tx, actorUserId), {
    gradeExistsInOrganization: Boolean(grade),
    teacherAssignedToGradeInYear: teacherAssigned,
    academicYearStatus,
  });

  if (!decision.allowed) return policyToMutation(decision);
  return null;
}

export async function assertCopyGroupAchievementPointsAccess(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  targetGradeId: string,
  sourceGradeId: string,
  academicYearId: string,
  academicYearStatus: string,
): Promise<MutationErr | null> {
  const [targetGrade, sourceGrade] = await Promise.all([
    tx.grade.findFirst({
      where: { id: targetGradeId, organizationId },
      select: { id: true },
    }),
    tx.grade.findFirst({
      where: { id: sourceGradeId, organizationId },
      select: { id: true },
    }),
  ]);
  const teacherAssignedTarget = targetGrade
    ? await loadTeacherAssigned(tx, actorUserId, targetGradeId, academicYearId)
    : false;
  const teacherAssignedSource = sourceGrade
    ? await loadTeacherAssigned(tx, actorUserId, sourceGradeId, academicYearId)
    : false;

  const decision = canCopyGroupAchievementPoints(await loadPolicySessionContext(tx, actorUserId), {
    target: {
      gradeExistsInOrganization: Boolean(targetGrade),
      teacherAssignedToGradeInYear: teacherAssignedTarget,
      academicYearStatus,
    },
    sourceGradeExistsInOrganization: Boolean(sourceGrade),
    teacherAssignedToSourceGradeInYear: teacherAssignedSource,
  });

  if (!decision.allowed) return policyToMutation(decision);
  return null;
}

export type ResolvableSuggestion = {
  id: string;
  pupilId: string;
  achievementId: string;
  tier: number;
  academicYearId: string;
  gradeId: string;
  awardKey: string;
  evidenceCheckIds: string[];
  status: string;
  yearIsClosed: boolean;
};

/**
 * AZ-66 — loads the suggestion by id inside the actor's organization and decides access from the DB
 * (group, assignment in the suggestion's year, year status). Foreign / unknown → NOT_FOUND.
 */
export async function assertResolveSuggestionAccess(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  suggestionId: string,
): Promise<{ error: MutationErr } | { suggestion: ResolvableSuggestion }> {
  const row = await tx.achievementSuggestion.findFirst({
    where: { id: suggestionId, pupil: { organizationId } },
    select: {
      id: true,
      pupilId: true,
      achievementId: true,
      tier: true,
      academicYearId: true,
      gradeId: true,
      awardKey: true,
      evidenceCheckIds: true,
      status: true,
      academicYear: { select: { status: true } },
    },
  });
  const teacherAssigned = row
    ? await loadTeacherAssigned(tx, actorUserId, row.gradeId, row.academicYearId)
    : false;

  const decision = canResolveAchievementSuggestion(await loadPolicySessionContext(tx, actorUserId), {
    suggestionExistsInOrganization: Boolean(row),
    teacherAssignedToSuggestionGradeInYear: teacherAssigned,
    academicYearStatus: row?.academicYear.status ?? "",
  });
  if (!decision.allowed || !row) {
    const mapped = policyToMutation(decision);
    // Unknown / foreign suggestion keeps its own code (contract §7); the role gate stays FORBIDDEN.
    return {
      error:
        mapped.code === MUTATION_ERROR_CODES.NOT_FOUND
          ? {
              ok: false,
              code: MUTATION_ERROR_CODES.ACHIEVEMENT_SUGGESTION_NOT_FOUND,
              message: "teacher.achievements.suggestion_not_found",
            }
          : mapped,
    };
  }

  const { academicYear, ...rest } = row;
  return {
    suggestion: { ...rest, yearIsClosed: academicYear.status === ACADEMIC_YEAR_STATUS.CLOSED },
  };
}
