"use client";

import { ContentText } from "@/components/atoms/ContentText";
import { Input } from "@/components/ui/input";
import type { ManualAwardPointsRange } from "@/lib/achievements/manual-award-types";
import { fillMessage } from "@/lib/messages/fill-message";
import type { TeacherAchievementsMessages } from "@/lib/messages/teacher-achievements-messages";

type ManualAwardPointsFieldProps = {
  value: string;
  onValueChange: (next: string) => void;
  achievement: ManualAwardPointsRange | undefined;
  error: string | null;
  disabled: boolean;
  messages: TeacherAchievementsMessages;
};

/** ADR-023: events show «usual / max» and an empty field is an error, never 0. */
export const ManualAwardPointsField = ({
  value,
  onValueChange,
  achievement,
  error,
  disabled,
  messages,
}: ManualAwardPointsFieldProps) => {
  const hint = !achievement
    ? null
    : achievement.isEvent
      ? fillMessage(messages.awardPointsHintEventTemplate, {
          usual: achievement.usualPoints,
          max: achievement.maxPoints,
        })
      : fillMessage(messages.awardPointsHintTemplate, { catalog: achievement.catalogPoints });

  return (
    <label className="grid gap-hint">
      <ContentText className="text-sm font-medium text-ink">{messages.awardPointsLabel}</ContentText>
      <Input
        name="points"
        inputMode="numeric"
        value={value}
        disabled={disabled}
        aria-invalid={error !== null}
        className="tabular-nums"
        onChange={(event) => onValueChange(event.target.value)}
      />
      {error ? (
        <ContentText className="text-sm text-danger" role="alert">
          {error}
        </ContentText>
      ) : null}
      {hint ? <ContentText className="text-sm text-muted">{hint}</ContentText> : null}
    </label>
  );
};
