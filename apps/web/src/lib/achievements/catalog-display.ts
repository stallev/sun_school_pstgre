import { ACHIEVEMENT_KIND, type AchievementKind } from "@sunschool/domain";

export const REWARD_CATEGORY_ORDER = ["CONSISTENCY", "EFFORT", "MEMORY"] as const;
export type RewardCategoryKey = (typeof REWARD_CATEGORY_ORDER)[number];

export const PRACTICE_ACHIEVEMENT_CODE = "practice";
export const WORSHIP_RECITAL_ACHIEVEMENT_CODE = "worship_recital";
export const SCRIPTURE_RECITAL_ACHIEVEMENT_CODE = "scripture_recital";
export const LESSON_TALK_ACHIEVEMENT_CODE = "lesson_talk";
export const ACTIVE_WORK_ACHIEVEMENT_CODE = "active_work";
/** ADR-021 / ADR-023: four events shown in the check-lesson dialog, in display order. */
export const CHECK_LESSON_AWARD_CODES = [
  SCRIPTURE_RECITAL_ACHIEVEMENT_CODE,
  WORSHIP_RECITAL_ACHIEVEMENT_CODE,
  LESSON_TALK_ACHIEVEMENT_CODE,
  ACTIVE_WORK_ACHIEVEMENT_CODE,
] as const;
/** Events tied to the lesson date: no date field, the lesson date is sent. */
export const CHECK_LESSON_LESSON_DATE_CODES = [
  LESSON_TALK_ACHIEVEMENT_CODE,
  ACTIVE_WORK_ACHIEVEMENT_CODE,
] as const;
export type CheckLessonAwardCode = (typeof CHECK_LESSON_AWARD_CODES)[number];

export type CatalogTierDto = {
  tier: number;
  length: number;
  points: number;
};

export type CatalogRowDto = {
  id: string;
  code: string;
  kind: AchievementKind;
  nameRu: string;
  nameEn: string;
  descriptionRu: string | null;
  descriptionEn: string | null;
  category: string | null;
  ruleType: string;
  metric: string | null;
  threshold: number | null;
  /** ADR-023: upper bound a teacher may choose for an `EVENT`; null = group points. */
  maxManualPoints: number | null;
  isActive: boolean;
  tiers: CatalogTierDto[];
  activePenaltyCount: number;
  kindLocked: boolean;
};

export const isPenaltyRow = (row: CatalogRowDto): boolean => row.kind === ACHIEVEMENT_KIND.PENALTY;
