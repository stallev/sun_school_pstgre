"use client";

import { useActionState, useMemo, useState } from "react";
import { Loader2Icon } from "lucide-react";
import type { MutationResult } from "@sunschool/domain";
import { awardManuallyFormAction } from "@/actions/teacher-achievements";
import { ManualAwardPointsField } from "@/components/achievements/ManualAwardPointsField.client";
import { ManualAwardEvidencePicker } from "@/components/achievements/ManualAwardEvidencePicker.client";
import { ContentText } from "@/components/atoms/ContentText";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormDateField } from "@/components/ui/form-date-field";
import { FormSelect } from "@/components/ui/form-select";
import type { ManualAwardFormData } from "@/lib/achievements/manual-award-types";
import { pickPointsFieldError } from "@/lib/achievements/pick-points-field-error";
import { getAwardPointsError } from "@/lib/achievements/validate-award-points";
import { useAdminFormMutation } from "@/lib/admin/use-admin-form-mutation";
import type { Dictionary } from "@/lib/messages/get-dictionary";
import type { TeacherAchievementsMessages } from "@/lib/messages/teacher-achievements-messages";
type ManualAwardDialogFormProps = {
  gradeId: string;
  academicYearId: string;
  formData: ManualAwardFormData;
  fixedPupilId?: string;
  messages: TeacherAchievementsMessages;
  dictionaries: Record<string, Dictionary>;
  formError: string;
  onClose: () => void;
};

const optionKey = (achievementId: string, tier: number) => `${achievementId}:${tier}`;

export const ManualAwardDialogForm = ({
  gradeId,
  academicYearId,
  formData,
  fixedPupilId,
  messages,
  dictionaries,
  formError,
  onClose,
}: ManualAwardDialogFormProps) => {
  const [state, formAction, pending] = useActionState<
    MutationResult<{ awardId: string }> | null,
    FormData
  >(awardManuallyFormAction, null);

  const defaultPupilId = fixedPupilId ?? formData.pupils[0]?.pupilId ?? "";
  const defaultAchievement = formData.achievements[0];
  const [pupilId, setPupilId] = useState(defaultPupilId);
  const [achievementKey, setAchievementKey] = useState(
    defaultAchievement ? optionKey(defaultAchievement.achievementId, defaultAchievement.tier) : "",
  );
  const [points, setPoints] = useState(String(defaultAchievement?.usualPoints ?? ""));
  const [pointsTouched, setPointsTouched] = useState(false);
  const [selectedChecks, setSelectedChecks] = useState<Set<string>>(new Set());
  const [eventOn, setEventOn] = useState(formData.eventDate.today);
  // The server points error is shown until the teacher edits the field again.
  const [pointsEditedAtState, setPointsEditedAtState] = useState<MutationResult<{ awardId: string }> | null>(null);

  const selectedAchievement = useMemo(
    () =>
      formData.achievements.find(
        (row) => optionKey(row.achievementId, row.tier) === achievementKey,
      ),
    [achievementKey, formData.achievements],
  );

  useAdminFormMutation({
    state,
    dictionaries,
    successMessage: messages.toastAwardIssued,
    formErrorFallback: formError,
    onSuccess: onClose,
  });

  const isEvent = selectedAchievement?.isEvent ?? false;
  const activeEvidenceNeed = selectedAchievement?.evidenceNeed ?? 0;
  const selectedCount = selectedChecks.size;
  const evidenceOk = activeEvidenceNeed === 0 || selectedCount >= activeEvidenceNeed;
  const eventOk = !isEvent || eventOn !== "";
  const pointsError = getAwardPointsError(points, selectedAchievement?.maxPoints, messages);
  const serverPointsError = state === pointsEditedAtState ? null : pickPointsFieldError(state, dictionaries);

  const handleAchievementChange = (nextKey: string) => {
    setAchievementKey(nextKey);
    const row = formData.achievements.find(
      (item) => optionKey(item.achievementId, item.tier) === nextKey,
    );
    if (row) setPoints(String(row.usualPoints));
    setPointsTouched(false);
    setSelectedChecks(new Set());
  };

  return (
    <DialogContent closeLabel={messages.closeLabel} className="max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{messages.awardDialogTitle}</DialogTitle>
        <DialogDescription>{messages.awardDialogDescription}</DialogDescription>
      </DialogHeader>
      <form action={formAction} className="grid gap-4" aria-busy={pending}>
        <input type="hidden" name="academicYearId" value={academicYearId} />
        <input type="hidden" name="gradeId" value={gradeId} />
        <input type="hidden" name="pupilId" value={pupilId} />
        <input type="hidden" name="achievementId" value={selectedAchievement?.achievementId ?? ""} />
        <input type="hidden" name="tier" value={selectedAchievement?.tier ?? 1} />
        {Array.from(selectedChecks).map((checkId) => (
          <input key={checkId} type="hidden" name="checkIds" value={checkId} />
        ))}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="grid gap-1">
            <ContentText className="text-sm font-medium text-ink">{messages.awardPupilLabel}</ContentText>
            <FormSelect
              value={pupilId}
              disabled={pending || Boolean(fixedPupilId)}
              options={formData.pupils.map((row) => ({ value: row.pupilId, label: row.displayName }))}
              onValueChange={setPupilId}
            />
          </label>
          <ManualAwardPointsField
            value={points}
            onValueChange={(next) => {
              setPoints(next);
              setPointsTouched(true);
              setPointsEditedAtState(state);
            }}
            achievement={selectedAchievement}
            error={(pointsTouched ? pointsError : null) ?? serverPointsError}
            disabled={pending}
            messages={messages}
          />
        </div>
        <label className="grid gap-1">
          <ContentText className="text-sm font-medium text-ink">{messages.awardAchievementLabel}</ContentText>
          <FormSelect
            value={achievementKey}
            disabled={pending}
            options={formData.achievements.map((row) => ({
              value: optionKey(row.achievementId, row.tier),
              label: row.label,
            }))}
            onValueChange={handleAchievementChange}
          />
        </label>
        {selectedAchievement && activeEvidenceNeed > 0 ? (
          <ManualAwardEvidencePicker
            key={`${pupilId}-${achievementKey}`}
            pupilId={pupilId}
            achievementId={selectedAchievement.achievementId}
            tier={selectedAchievement.tier}
            academicYearId={academicYearId}
            evidenceNeed={activeEvidenceNeed}
            messages={messages}
            dictionaries={dictionaries}
            formError={formError}
            selectedChecks={selectedChecks}
            onSelectedChecksChange={setSelectedChecks}
            disabled={pending}
          />
        ) : null}
        {isEvent ? (
          <label className="grid gap-1">
            <ContentText className="text-sm font-medium text-ink">{messages.awardEventDateLabel}</ContentText>
            <FormDateField
              name="eventOn"
              value={eventOn}
              onValueChange={setEventOn}
              min={formData.eventDate.min}
              max={formData.eventDate.today}
              disabled={pending}
              locale={formData.eventDate.locale}
              calendarAriaLabel={messages.awardEventCalendarAria}
            />
          </label>
        ) : null}
        <label className="grid gap-1">
          <ContentText className="text-sm font-medium text-ink">{messages.awardReasonLabel}</ContentText>
          <textarea
            name="reason"
            rows={2}
            required
            disabled={pending}
            placeholder={messages.awardReasonPlaceholder}
            className="w-full rounded-lg border border-input bg-surface px-3 py-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={pending} onClick={onClose}>
            {messages.cancel}
          </Button>
          <Button type="submit" disabled={pending || !evidenceOk || !eventOk || !pupilId || pointsError !== null} aria-busy={pending}>
            {pending ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : null}
            {pending ? messages.saving : messages.awardSubmit}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
};
