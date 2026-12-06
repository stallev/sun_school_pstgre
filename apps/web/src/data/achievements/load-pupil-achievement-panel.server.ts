import "server-only";

import {
  ACADEMIC_YEAR_STATUS,
  ACCOUNT_STATUS,
  ACHIEVEMENT_RULE_TYPE,
  AWARD_SOURCE,
  PENALTY_STATUS,
  USER_ROLE,
} from "@sunschool/domain";
import type { PrismaClient } from "@sunschool/db";
import { canRevokeAward, teacherRevokeUntil } from "@sunschool/policy-server";
import { canActOnSuggestions } from "@/lib/achievements/can-act-on-suggestions";
import { userHasAdminRole } from "@/data/access/access-admin-guards.server";
import { formatDateTime } from "@/lib/i18n/format";
import { formatLessonDisplayDate } from "@/lib/lesson/format-lesson-display-date";
import { loadGradeAchievementUi } from "./load-grade-achievement-ui.server";
import type { MessageLocale } from "@/lib/messages/dictionary-types";

import type {
  PupilAwardRow,
  PupilPenaltyRow,
  PupilSuggestionRow,
} from "@/lib/achievements/pupil-achievement-panel-types";
import { loadPupilSuggestions } from "./load-pupil-suggestions.server";

export type { PupilAwardRow, PupilPenaltyRow, PupilSuggestionRow } from "@/lib/achievements/pupil-achievement-panel-types";

export type PupilAchievementPanelData =
  | { kind: "hidden" }
  | {
      kind: "panel";
      modeOn: boolean;
      canMutate: boolean;
      isAdmin: boolean;
      awards: PupilAwardRow[];
      penalties: PupilPenaltyRow[];
      suggestions: PupilSuggestionRow[];
    };

export async function loadPupilAchievementPanel(
  db: PrismaClient,
  actorUserId: string,
  pupilId: string,
  gradeId: string | null,
  academicYearId: string,
  locale: MessageLocale,
  timeZone: string,
  yearClosed: boolean,
): Promise<PupilAchievementPanelData> {
  if (!gradeId) return { kind: "hidden" };
  const ui = await loadGradeAchievementUi(db, gradeId, academicYearId, locale, timeZone);
  if (!ui) return { kind: "hidden" };

  const isAdmin = await userHasAdminRole(db, actorUserId);
  const canMutate = ui.achievementsEnabled && (!yearClosed || isAdmin);

  const [awards, penalties, suggestions] = await Promise.all([
    db.achievementAward.findMany({
      where: { pupilId, academicYearId },
      orderBy: { awardedAt: "desc" },
      select: {
        id: true,
        tier: true,
        points: true,
        source: true,
        reason: true,
        awardedAt: true,
        awardedById: true,
        revokedAt: true,
        achievement: { select: { nameRu: true, nameEn: true, ruleType: true } },
        evidence: {
          select: {
            check: {
              select: {
                lesson: { select: { ordinal: true, lessonDate: true } },
              },
            },
          },
        },
      },
    }),
    db.penalty.findMany({
      where: { pupilId, lesson: { academicYearId } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        points: true,
        status: true,
        achievement: { select: { nameRu: true } },
        lesson: { select: { academicYear: { select: { status: true } } } },
      },
    }),
    loadPupilSuggestions(db, {
      actorUserId,
      isAdmin,
      canAct: canActOnSuggestions(yearClosed, isAdmin),
      pupilId,
      academicYearId,
      locale,
      timeZone,
    }),
  ]);

  const now = new Date();
  const awardRows: PupilAwardRow[] = awards.map((row) => {
    const name = locale === "en" ? row.achievement.nameEn : row.achievement.nameRu;
    const evidenceLabels = row.evidence.map((evidence) => {
      const lesson = evidence.check.lesson;
      const dateLabel = formatLessonDisplayDate(lesson.lessonDate.toISOString().slice(0, 10), {
        locale,
        timeZone,
      });
      return locale === "en"
        ? `Lesson ${lesson.ordinal} · ${dateLabel}`
        : `урок ${lesson.ordinal} · ${dateLabel}`;
    });
    return {
      awardId: row.id,
      name,
      tier: row.tier,
      points: row.points,
      isManual: row.source === AWARD_SOURCE.MANUAL,
      isRevoked: row.revokedAt !== null,
      ...resolveRevokeRight(row),
      isEvent: row.achievement.ruleType === ACHIEVEMENT_RULE_TYPE.EVENT,
      evidenceLabels,
      reason: row.reason,
    };
  });

  // Same rule as the revoke check (contract 6.4): computed on the server, the client never derives it.
  function resolveRevokeRight(row: {
    revokedAt: Date | null;
    source: string;
    awardedById: string | null;
    awardedAt: Date;
    achievement: { ruleType: string };
  }): { canRevoke: boolean; revokeUntil: string | null; revokeUntilLabel: string | null } {
    // The panel only renders for a pupil the actor already may view, so "teaches in the year" holds.
    const decision = canRevokeAward(
      {
        userId: actorUserId,
        status: ACCOUNT_STATUS.ACTIVE,
        roles: [isAdmin ? USER_ROLE.ADMIN : USER_ROLE.TEACHER],
      },
      {
        awardExistsInOrganization: true,
        teacherTeachesPupilInAwardYear: true,
        alreadyRevoked: row.revokedAt !== null,
        isManualEvent:
          row.source === AWARD_SOURCE.MANUAL && row.achievement.ruleType === ACHIEVEMENT_RULE_TYPE.EVENT,
        awardedByActor: row.awardedById === actorUserId,
        academicYearStatus: yearClosed ? ACADEMIC_YEAR_STATUS.CLOSED : ACADEMIC_YEAR_STATUS.ACTIVE,
        awardedAt: row.awardedAt,
        now,
      },
    );
    if (isAdmin || !decision.allowed) {
      return { canRevoke: decision.allowed, revokeUntil: null, revokeUntilLabel: null };
    }
    const until = teacherRevokeUntil(row.awardedAt);
    const canRevoke = decision.allowed;
    return {
      canRevoke,
      revokeUntil: canRevoke ? until.toISOString() : null,
      revokeUntilLabel: canRevoke
        ? formatDateTime(until, { locale, timeZone, dateStyle: "medium", timeStyle: "short" })
        : null,
    };
  }

  const penaltyRows: PupilPenaltyRow[] = penalties.map((row) => ({
    penaltyId: row.id,
    name: row.achievement.nameRu,
    points: row.points,
    status: row.status,
    canCancel:
      row.status === PENALTY_STATUS.ACTIVE &&
      (isAdmin || !yearClosed),
  }));

  return {
    kind: "panel",
    modeOn: ui.achievementsEnabled,
    canMutate,
    isAdmin,
    awards: awardRows,
    penalties: penaltyRows,
    suggestions,
  };
}
