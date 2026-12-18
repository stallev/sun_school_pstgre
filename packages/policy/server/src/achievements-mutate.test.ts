import { describe, expect, it } from "vitest";
import {
  ACADEMIC_YEAR_STATUS,
  ACCOUNT_STATUS,
  USER_ROLE,
  type AccountStatus,
  type UserRole,
} from "@sunschool/domain";
import {
  canAwardEventInGrade,
  canAwardManually,
  canCopyGroupAchievementPoints,
  canResolveAchievementSuggestion,
  canRevokeAward,
  canSetGroupAchievementMode,
  canSetGroupAchievementPoints,
  teacherRevokeUntil,
  type CanAwardManuallyFacts,
  type CanRevokeAwardFacts,
  type CanResolveAchievementSuggestionFacts,
  type CanCopyGroupAchievementPointsFacts,
  type CanSetGroupAchievementModeFacts,
  type CanSetGroupAchievementPointsFacts,
} from "./achievements-mutate";
import type { PolicySessionContext } from "./context";

const ctx = (roles: UserRole[], status: AccountStatus = ACCOUNT_STATUS.ACTIVE): PolicySessionContext => ({
  userId: "u1",
  status,
  roles,
});

const FORBIDDEN = { allowed: false, reason: "FORBIDDEN" } as const;
const NOT_FOUND = { allowed: false, reason: "NOT_FOUND" } as const;

const awardFacts = (overrides: Partial<CanAwardManuallyFacts> = {}): CanAwardManuallyFacts => ({
  pupilExistsInOrganization: true,
  teacherCanAccessPupil: true,
  ...overrides,
});

describe("canAwardManually (AZ-53, AZ-D4)", () => {
  it("allows admin for an existing pupil", () => {
    expect(canAwardManually(ctx([USER_ROLE.ADMIN]), awardFacts())).toEqual({ allowed: true });
    expect(
      canAwardManually(ctx([USER_ROLE.ADMIN]), awardFacts({ teacherCanAccessPupil: false })),
    ).toEqual({ allowed: true });
  });

  it("allows teacher when the pupil is in a reachable group", () => {
    expect(canAwardManually(ctx([USER_ROLE.TEACHER]), awardFacts())).toEqual({ allowed: true });
  });

  it("returns NOT_FOUND for a foreign pupil", () => {
    expect(
      canAwardManually(ctx([USER_ROLE.TEACHER]), awardFacts({ pupilExistsInOrganization: false })),
    ).toEqual(NOT_FOUND);
    expect(
      canAwardManually(ctx([USER_ROLE.ADMIN]), awardFacts({ pupilExistsInOrganization: false })),
    ).toEqual(NOT_FOUND);
  });

  it("returns NOT_FOUND when teacher cannot access the pupil", () => {
    expect(
      canAwardManually(ctx([USER_ROLE.TEACHER]), awardFacts({ teacherCanAccessPupil: false })),
    ).toEqual(NOT_FOUND);
  });

  it("forbids a user without teacher or admin role", () => {
    expect(canAwardManually(ctx([]), awardFacts())).toEqual(FORBIDDEN);
  });

  it("forbids an inactive user", () => {
    expect(canAwardManually(ctx([USER_ROLE.TEACHER], ACCOUNT_STATUS.DISABLED), awardFacts())).toEqual(
      FORBIDDEN,
    );
  });
});

const modeFacts = (
  overrides: Partial<CanSetGroupAchievementModeFacts> = {},
): CanSetGroupAchievementModeFacts => ({
  gradeExistsInOrganization: true,
  teacherAssignedToGradeInYear: true,
  ...overrides,
});

describe("canSetGroupAchievementMode (AZ-55, AZ-D4)", () => {
  it("allows admin for an existing grade", () => {
    expect(canSetGroupAchievementMode(ctx([USER_ROLE.ADMIN]), modeFacts())).toEqual({ allowed: true });
    expect(
      canSetGroupAchievementMode(
        ctx([USER_ROLE.ADMIN]),
        modeFacts({ teacherAssignedToGradeInYear: false }),
      ),
    ).toEqual({ allowed: true });
  });

  it("allows teacher when assigned to the grade in the year", () => {
    expect(canSetGroupAchievementMode(ctx([USER_ROLE.TEACHER]), modeFacts())).toEqual({ allowed: true });
  });

  it("returns NOT_FOUND for a foreign grade", () => {
    expect(
      canSetGroupAchievementMode(
        ctx([USER_ROLE.TEACHER]),
        modeFacts({ gradeExistsInOrganization: false }),
      ),
    ).toEqual(NOT_FOUND);
  });

  it("returns NOT_FOUND when teacher is not assigned to the grade", () => {
    expect(
      canSetGroupAchievementMode(
        ctx([USER_ROLE.TEACHER]),
        modeFacts({ teacherAssignedToGradeInYear: false }),
      ),
    ).toEqual(NOT_FOUND);
  });
});

const pointsFacts = (
  overrides: Partial<CanSetGroupAchievementPointsFacts> = {},
): CanSetGroupAchievementPointsFacts => ({
  gradeExistsInOrganization: true,
  teacherAssignedToGradeInYear: true,
  academicYearStatus: ACADEMIC_YEAR_STATUS.ACTIVE,
  ...overrides,
});

describe("canSetGroupAchievementPoints (AZ-65)", () => {
  it("allows admin for a closed year", () => {
    expect(
      canSetGroupAchievementPoints(
        ctx([USER_ROLE.ADMIN]),
        pointsFacts({ academicYearStatus: ACADEMIC_YEAR_STATUS.CLOSED }),
      ),
    ).toEqual({ allowed: true });
  });

  it("returns YEAR_CLOSED for teacher in a closed year", () => {
    expect(
      canSetGroupAchievementPoints(
        ctx([USER_ROLE.TEACHER]),
        pointsFacts({ academicYearStatus: ACADEMIC_YEAR_STATUS.CLOSED }),
      ),
    ).toEqual({ allowed: false, reason: "YEAR_CLOSED" });
  });

  it("returns NOT_FOUND for a foreign grade", () => {
    expect(
      canSetGroupAchievementPoints(
        ctx([USER_ROLE.TEACHER]),
        pointsFacts({ gradeExistsInOrganization: false }),
      ),
    ).toEqual(NOT_FOUND);
  });
});

const copyFacts = (
  overrides: Partial<CanCopyGroupAchievementPointsFacts> = {},
): CanCopyGroupAchievementPointsFacts => ({
  target: pointsFacts(),
  sourceGradeExistsInOrganization: true,
  teacherAssignedToSourceGradeInYear: true,
  ...overrides,
});

describe("canCopyGroupAchievementPoints (AZ-65)", () => {
  it("returns NOT_FOUND when source grade is foreign", () => {
    expect(
      canCopyGroupAchievementPoints(
        ctx([USER_ROLE.TEACHER]),
        copyFacts({ sourceGradeExistsInOrganization: false }),
      ),
    ).toEqual(NOT_FOUND);
  });

  it("allows admin when source exists", () => {
    expect(canCopyGroupAchievementPoints(ctx([USER_ROLE.ADMIN]), copyFacts())).toEqual({
      allowed: true,
    });
  });
});

describe("canRevokeAward (AZ-54, ADR-023)", () => {
  const NOW = new Date("2026-12-10T12:00:00.000Z");
  const revokeFacts = (overrides: Partial<CanRevokeAwardFacts> = {}): CanRevokeAwardFacts => ({
    awardExistsInOrganization: true,
    teacherTeachesPupilInAwardYear: true,
    alreadyRevoked: false,
    isManualEvent: true,
    awardedByActor: true,
    academicYearStatus: ACADEMIC_YEAR_STATUS.ACTIVE,
    awardedAt: new Date("2026-12-09T12:00:00.000Z"),
    now: NOW,
    ...overrides,
  });
  const teacher = ctx([USER_ROLE.TEACHER]);
  const deny = (reason: string) => ({ allowed: false, reason });

  it("allows admin on any award, even a foreign rule award in a closed year", () => {
    expect(
      canRevokeAward(
        ctx([USER_ROLE.ADMIN]),
        revokeFacts({ isManualEvent: false, awardedByActor: false, academicYearStatus: ACADEMIC_YEAR_STATUS.CLOSED }),
      ),
    ).toEqual({ allowed: true });
  });

  it("allows a teacher's own recent manual event award", () => {
    expect(canRevokeAward(teacher, revokeFacts())).toEqual({ allowed: true });
  });

  it("allows a teacher exactly at 7 days and denies one millisecond later", () => {
    const awardedAt = new Date(NOW.getTime() - 7 * 24 * 60 * 60 * 1000);
    expect(canRevokeAward(teacher, revokeFacts({ awardedAt }))).toEqual({ allowed: true });
    expect(canRevokeAward(teacher, revokeFacts({ awardedAt: new Date(awardedAt.getTime() - 1) }))).toEqual(
      deny("REVOKE_WINDOW_EXPIRED"),
    );
  });

  it("denies another teacher's award and non-event awards", () => {
    expect(canRevokeAward(teacher, revokeFacts({ awardedByActor: false }))).toEqual(deny("REVOKE_NOT_ALLOWED"));
    expect(canRevokeAward(teacher, revokeFacts({ isManualEvent: false }))).toEqual(deny("REVOKE_NOT_ALLOWED"));
  });

  it("denies a closed year after ownership checks", () => {
    expect(
      canRevokeAward(teacher, revokeFacts({ academicYearStatus: ACADEMIC_YEAR_STATUS.CLOSED })),
    ).toEqual(deny("YEAR_CLOSED"));
  });

  it("masks a missing award or a pupil outside the teacher's groups as NOT_FOUND", () => {
    expect(canRevokeAward(teacher, revokeFacts({ awardExistsInOrganization: false }))).toEqual(NOT_FOUND);
    expect(canRevokeAward(teacher, revokeFacts({ teacherTeachesPupilInAwardYear: false }))).toEqual(NOT_FOUND);
  });

  it("reports an already revoked award before other denials, for admin and teacher", () => {
    expect(canRevokeAward(teacher, revokeFacts({ alreadyRevoked: true, awardedByActor: false }))).toEqual(
      deny("ALREADY_REVOKED"),
    );
    expect(canRevokeAward(ctx([USER_ROLE.ADMIN]), revokeFacts({ alreadyRevoked: true }))).toEqual(
      deny("ALREADY_REVOKED"),
    );
  });

  it("forbids a user without a role and an inactive admin", () => {
    expect(canRevokeAward(ctx([]), revokeFacts())).toEqual(FORBIDDEN);
    expect(canRevokeAward(ctx([USER_ROLE.ADMIN], ACCOUNT_STATUS.DISABLED), revokeFacts())).toEqual(FORBIDDEN);
  });

  it("computes the revoke deadline as awarded_at plus 7 days", () => {
    expect(teacherRevokeUntil(new Date("2026-12-01T00:00:00.000Z")).toISOString()).toBe(
      "2026-12-08T00:00:00.000Z",
    );
  });
});

const suggestionFacts = (
  overrides: Partial<CanResolveAchievementSuggestionFacts> = {},
): CanResolveAchievementSuggestionFacts => ({
  suggestionExistsInOrganization: true,
  teacherAssignedToSuggestionGradeInYear: true,
  academicYearStatus: ACADEMIC_YEAR_STATUS.ACTIVE,
  ...overrides,
});

describe("canResolveAchievementSuggestion (AZ-66)", () => {
  it("allows an assigned teacher in the active year", () => {
    expect(canResolveAchievementSuggestion(ctx([USER_ROLE.TEACHER]), suggestionFacts())).toEqual({
      allowed: true,
    });
  });

  it("returns NOT_FOUND for a foreign group", () => {
    expect(
      canResolveAchievementSuggestion(
        ctx([USER_ROLE.TEACHER]),
        suggestionFacts({ teacherAssignedToSuggestionGradeInYear: false }),
      ),
    ).toEqual(NOT_FOUND);
  });

  it("returns YEAR_CLOSED for a teacher, allows admin in a closed year", () => {
    const closed = suggestionFacts({ academicYearStatus: ACADEMIC_YEAR_STATUS.CLOSED });
    expect(canResolveAchievementSuggestion(ctx([USER_ROLE.TEACHER]), closed)).toEqual({
      allowed: false,
      reason: "YEAR_CLOSED",
    });
    expect(canResolveAchievementSuggestion(ctx([USER_ROLE.ADMIN]), closed)).toEqual({ allowed: true });
  });

  it("admin reaches any existing suggestion; unknown suggestion is NOT_FOUND", () => {
    expect(
      canResolveAchievementSuggestion(
        ctx([USER_ROLE.ADMIN]),
        suggestionFacts({ teacherAssignedToSuggestionGradeInYear: false }),
      ),
    ).toEqual({ allowed: true });
    expect(
      canResolveAchievementSuggestion(
        ctx([USER_ROLE.ADMIN]),
        suggestionFacts({ suggestionExistsInOrganization: false }),
      ),
    ).toEqual(NOT_FOUND);
  });

  it("returns FORBIDDEN for parent, no role and disabled account", () => {
    expect(canResolveAchievementSuggestion(ctx([USER_ROLE.PARENT]), suggestionFacts())).toEqual(FORBIDDEN);
    expect(canResolveAchievementSuggestion(ctx([]), suggestionFacts())).toEqual(FORBIDDEN);
    expect(
      canResolveAchievementSuggestion(ctx([USER_ROLE.ADMIN], ACCOUNT_STATUS.DISABLED), suggestionFacts()),
    ).toEqual(FORBIDDEN);
  });
});

describe("canAwardEventInGrade (AZ-53)", () => {
  it("allows admin without an assignment", () => {
    expect(canAwardEventInGrade(ctx([USER_ROLE.ADMIN]), { teacherAssignedToEventGrade: false })).toEqual({
      allowed: true,
    });
  });

  it("allows an assigned teacher", () => {
    expect(canAwardEventInGrade(ctx([USER_ROLE.TEACHER]), { teacherAssignedToEventGrade: true })).toEqual({
      allowed: true,
    });
  });

  it("masks a group the teacher does not teach as NOT_FOUND", () => {
    expect(canAwardEventInGrade(ctx([USER_ROLE.TEACHER]), { teacherAssignedToEventGrade: false })).toEqual(
      NOT_FOUND,
    );
  });

  it("forbids a disabled account", () => {
    expect(
      canAwardEventInGrade(ctx([USER_ROLE.ADMIN], ACCOUNT_STATUS.DISABLED), {
        teacherAssignedToEventGrade: true,
      }),
    ).toEqual(FORBIDDEN);
  });
});
