import { fillMessage } from "@/lib/messages/fill-message";
import type { TeacherAchievementsMessages } from "@/lib/messages/teacher-achievements-messages";

/** Empty or non-positive is «required», above the cap is «exceed» (ADR-023 §5.4). */
export const getAwardPointsError = (
  value: string,
  maxPoints: number | undefined,
  messages: Pick<TeacherAchievementsMessages, "awardPointsRequired" | "awardPointsExceedMaxTemplate">,
): string | null => {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1) return messages.awardPointsRequired;
  if (maxPoints !== undefined && Number(trimmed) > maxPoints) {
    return fillMessage(messages.awardPointsExceedMaxTemplate, { max: maxPoints });
  }
  return null;
};
