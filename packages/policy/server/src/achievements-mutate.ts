import { ACADEMIC_YEAR_STATUS, TEACHER_REVOKE_WINDOW_DAYS, USER_ROLE } from "@sunschool/domain";
import { ALLOWED, isActive, type PolicyDecision, type PolicySessionContext } from "./context";

export type CanSetGroupAchievementModeFacts = {
  gradeExistsInOrganization: boolean;
  teacherAssignedToGradeInYear: boolean;
};

export type CanAwardManuallyFacts = {
  pupilExistsInOrganization: boolean;
  teacherCanAccessPupil: boolean;
};

const NOT_FOUND: PolicyDecision = { allowed: false, reason: "NOT_FOUND" };
const FORBIDDEN: PolicyDecision = { allowed: false, reason: "FORBIDDEN" };

const hasAwardRole = (context: PolicySessionContext): boolean =>
  context.roles.includes(USER_ROLE.ADMIN) || context.roles.includes(USER_ROLE.TEACHER);

/** AZ-53, AZ-D4 — manual award; teacher only for reachable pupils; admin any. */
export function canAwardManually(
  context: PolicySessionContext,
  facts: CanAwardManuallyFacts,
): PolicyDecision {
  if (!isActive(context) || !hasAwardRole(context)) return FORBIDDEN;
  if (!facts.pupilExistsInOrganization) return NOT_FOUND;

  if (context.roles.includes(USER_ROLE.ADMIN)) return ALLOWED;

  return facts.teacherCanAccessPupil ? ALLOWED : NOT_FOUND;
}

export type CanAwardEventInGradeFacts = { teacherAssignedToEventGrade: boolean };

/** AZ-53 — EVENT award: teacher must teach the group the pupil was in on the event date; admin any. */
export function canAwardEventInGrade(
  context: PolicySessionContext,
  facts: CanAwardEventInGradeFacts,
): PolicyDecision {
  if (!isActive(context) || !hasAwardRole(context)) return FORBIDDEN;
  if (context.roles.includes(USER_ROLE.ADMIN)) return ALLOWED;
  return facts.teacherAssignedToEventGrade ? ALLOWED : NOT_FOUND;
}

/** AZ-55, AZ-D4 — group achievement mode; teacher only assigned grade in year; admin any. */
export function canSetGroupAchievementMode(
  context: PolicySessionContext,
  facts: CanSetGroupAchievementModeFacts,
): PolicyDecision {
  if (!isActive(context) || !hasAwardRole(context)) return FORBIDDEN;
  if (!facts.gradeExistsInOrganization) return NOT_FOUND;

  if (context.roles.includes(USER_ROLE.ADMIN)) return ALLOWED;

  return facts.teacherAssignedToGradeInYear ? ALLOWED : NOT_FOUND;
}

export type CanSetGroupAchievementPointsFacts = CanSetGroupAchievementModeFacts & {
  academicYearStatus: string;
};

/** AZ-65 — group achievement points; teacher only assigned grade in active year; admin any year. */
export function canSetGroupAchievementPoints(
  context: PolicySessionContext,
  facts: CanSetGroupAchievementPointsFacts,
): PolicyDecision {
  const base = canSetGroupAchievementMode(context, facts);
  if (!base.allowed) return base;

  const isTeacherOnly =
    context.roles.includes(USER_ROLE.TEACHER) && !context.roles.includes(USER_ROLE.ADMIN);
  if (isTeacherOnly && facts.academicYearStatus === ACADEMIC_YEAR_STATUS.CLOSED) {
    return { allowed: false, reason: "YEAR_CLOSED" };
  }
  return ALLOWED;
}

export type CanCopyGroupAchievementPointsFacts = {
  target: CanSetGroupAchievementPointsFacts;
  sourceGradeExistsInOrganization: boolean;
  teacherAssignedToSourceGradeInYear: boolean;
};

/** AZ-65 — copy group points; actor must reach source and target grades. */
export function canCopyGroupAchievementPoints(
  context: PolicySessionContext,
  facts: CanCopyGroupAchievementPointsFacts,
): PolicyDecision {
  const targetDecision = canSetGroupAchievementPoints(context, facts.target);
  if (!targetDecision.allowed) return targetDecision;

  if (!facts.sourceGradeExistsInOrganization) return NOT_FOUND;

  if (context.roles.includes(USER_ROLE.ADMIN)) return ALLOWED;

  return facts.teacherAssignedToSourceGradeInYear ? ALLOWED : NOT_FOUND;
}

const REVOKE_WINDOW_MS = TEACHER_REVOKE_WINDOW_DAYS * 24 * 60 * 60 * 1000;

/** Last instant a teacher may revoke an award (`awarded_at` + 7 days, inclusive). Pure, server time. */
export const teacherRevokeUntil = (awardedAt: Date): Date =>
  new Date(awardedAt.getTime() + REVOKE_WINDOW_MS);

export type RevokeDenyReason =
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "ALREADY_REVOKED"
  | "REVOKE_NOT_ALLOWED"
  | "YEAR_CLOSED"
  | "REVOKE_WINDOW_EXPIRED";

export type RevokeDecision = { allowed: true } | { allowed: false; reason: RevokeDenyReason };

export type CanRevokeAwardFacts = {
  awardExistsInOrganization: boolean;
  teacherTeachesPupilInAwardYear: boolean;
  alreadyRevoked: boolean;
  /** Award is `MANUAL` and its rule is `EVENT`. */
  isManualEvent: boolean;
  awardedByActor: boolean;
  academicYearStatus: string;
  awardedAt: Date;
  now: Date;
};

/**
 * AZ-54 / ADR-023 §4 п. 7 — admin revokes any award; teacher only their own recent `MANUAL` `EVENT`
 * award in the active year for a pupil they teach. Check order is fixed by contract §6.4.
 */
export function canRevokeAward(
  context: PolicySessionContext,
  facts: CanRevokeAwardFacts,
): RevokeDecision {
  if (!isActive(context) || !hasAwardRole(context)) return { allowed: false, reason: "FORBIDDEN" };
  if (!facts.awardExistsInOrganization) return { allowed: false, reason: "NOT_FOUND" };

  const isAdmin = context.roles.includes(USER_ROLE.ADMIN);
  if (!isAdmin && !facts.teacherTeachesPupilInAwardYear) {
    return { allowed: false, reason: "NOT_FOUND" };
  }
  if (facts.alreadyRevoked) return { allowed: false, reason: "ALREADY_REVOKED" };
  if (isAdmin) return { allowed: true };

  if (!facts.isManualEvent || !facts.awardedByActor) {
    return { allowed: false, reason: "REVOKE_NOT_ALLOWED" };
  }
  if (facts.academicYearStatus !== ACADEMIC_YEAR_STATUS.ACTIVE) {
    return { allowed: false, reason: "YEAR_CLOSED" };
  }
  if (facts.now.getTime() > teacherRevokeUntil(facts.awardedAt).getTime()) {
    return { allowed: false, reason: "REVOKE_WINDOW_EXPIRED" };
  }
  return { allowed: true };
}

export type CanResolveAchievementSuggestionFacts = {
  suggestionExistsInOrganization: boolean;
  teacherAssignedToSuggestionGradeInYear: boolean;
  academicYearStatus: string;
};

/**
 * AZ-66 — confirm / defer / dismiss a suggestion. Teacher: only a group assigned in the suggestion's
 * year, active year only; admin: any suggestion, closed year allowed (journaled by the caller).
 */
export function canResolveAchievementSuggestion(
  context: PolicySessionContext,
  facts: CanResolveAchievementSuggestionFacts,
): PolicyDecision {
  if (!isActive(context) || !hasAwardRole(context)) return FORBIDDEN;
  if (!facts.suggestionExistsInOrganization) return NOT_FOUND;
  if (context.roles.includes(USER_ROLE.ADMIN)) return ALLOWED;
  if (!facts.teacherAssignedToSuggestionGradeInYear) return NOT_FOUND;
  if (facts.academicYearStatus === ACADEMIC_YEAR_STATUS.CLOSED) {
    return { allowed: false, reason: "YEAR_CLOSED" };
  }
  return ALLOWED;
}
