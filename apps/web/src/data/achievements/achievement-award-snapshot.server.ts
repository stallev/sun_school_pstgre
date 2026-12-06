import "server-only";
import type { Prisma } from "@sunschool/db";

export type AchievementRuleSnapshotMeta = {
  pointsSource: "global" | "grade";
  gradeId: string;
  /** EVENT only (ADR-023 §4 п. 2): effective cap at award time. */
  maxPoints?: number;
  /** EVENT only: event date, kept after revoke frees `award_key`. */
  eventOn?: string;
};

export function buildAchievementRuleSnapshot(
  achievement: { code: string; ruleType: string; metric: string | null; threshold: number | null },
  tier: { tier: number; length: number; points: number },
  meta: AchievementRuleSnapshotMeta,
): Prisma.InputJsonValue {
  return {
    code: achievement.code,
    ruleType: achievement.ruleType,
    metric: achievement.metric,
    threshold: achievement.threshold,
    tier: tier.tier,
    length: tier.length,
    points: tier.points,
    pointsSource: meta.pointsSource,
    gradeId: meta.gradeId,
    ...(meta.maxPoints === undefined ? {} : { maxPoints: meta.maxPoints }),
    ...(meta.eventOn === undefined ? {} : { eventOn: meta.eventOn }),
  };
}
