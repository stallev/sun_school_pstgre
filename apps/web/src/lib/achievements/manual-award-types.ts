import type { MessageLocale } from "@/lib/messages/dictionary-types";

export type ManualAwardPupilOption = { pupilId: string; displayName: string };

export type ManualAwardAchievementOption = {
  achievementId: string;
  tier: number;
  label: string;
  /** Group points of the tier (override or catalog); the cap for non-event achievements. */
  catalogPoints: number;
  /** ADR-023: pre-filled value (events: `min(group points, max)`; otherwise group points). */
  usualPoints: number;
  /** ADR-023: upper bound for the points field (events: type maximum or group points). */
  maxPoints: number;
  evidenceNeed: number;
  /** Repeatable event (`EVENT`): date field instead of lessons (ADR-016). */
  isEvent: boolean;
};

/** Fields the points input needs: shared by the full award dialog and the check-lesson dialog. */
export type ManualAwardPointsRange = Pick<
  ManualAwardAchievementOption,
  "isEvent" | "catalogPoints" | "usualPoints" | "maxPoints"
>;

export type ManualAwardEvidenceOption = {
  checkId: string;
  label: string;
  suggested: boolean;
};

export type ManualAwardEventDate = {
  locale: MessageLocale;
  /** Default and upper bound: today in the school time zone (`YYYY-MM-DD`). */
  today: string;
  /** Academic year start (`YYYY-MM-DD`). */
  min: string;
};

export type ManualAwardFormData = {
  pupils: ManualAwardPupilOption[];
  achievements: ManualAwardAchievementOption[];
  eventDate: ManualAwardEventDate;
};
