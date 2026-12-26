"use client";

import { useActionState, useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import type { MutationResult } from "@sunschool/domain";
import { enrollPupilAction, unenrollPupilAction } from "@/actions/school-pupils";
import { ContentText } from "@/components/atoms/ContentText";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormSelect } from "@/components/ui/form-select";
import { StatusText } from "@/components/ui/status-text";
import type { TeacherAddCandidate, TeacherRosterRow } from "@/data/school/load-teacher-group-page.server";
import { useAdminFormMutation } from "@/lib/admin/use-admin-form-mutation";
import type { FormDateFieldCopy } from "@/lib/i18n/get-form-date-field-copy";
import type { TeacherRosterMessages } from "@/lib/messages/teacher-messages";
import { fillMessage } from "@/lib/messages/fill-message";
import type { Dictionary } from "@/lib/messages/get-dictionary";
import { PRODUCT_TOAST_DURATION_MS } from "@/lib/ui/product-toast";
import { toast } from "sonner";
import { PupilBirthDateDialog } from "@/components/teacher/PupilBirthDateDialog.client";

type RosterTableProps = {
  gradeId: string;
  pupils: readonly TeacherRosterRow[];
  addCandidates: readonly TeacherAddCandidate[];
  canMutate: boolean;
  defaultDate: string;
  messages: TeacherRosterMessages;
  dictionaries: Record<string, Dictionary>;
  formError: string;
  maxBirthDateIso: string;
  dateFieldCopy: FormDateFieldCopy;
  closeLabel: string;
};

export const RosterTable = ({
  gradeId,
  pupils,
  addCandidates,
  canMutate,
  defaultDate,
  messages,
  dictionaries,
  formError,
  maxBirthDateIso,
  dateFieldCopy,
  closeLabel,
}: RosterTableProps) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const [enrollState, enrollAction, enrollPending] = useActionState<MutationResult | null, FormData>(
    enrollPupilAction,
    null,
  );
  useAdminFormMutation({
    state: enrollState,
    dictionaries,
    successMessage: messages.toastEnrolled,
    formErrorFallback: formError,
    onSuccess: () => setSelected([]),
  });

  const pending = isPending || enrollPending;
  const allSelected = pupils.length > 0 && selected.length === pupils.length;

  const toggleAll = () => {
    setSelected(allSelected ? [] : pupils.map((row) => row.pupilId));
  };

  const toggleOne = (pupilId: string) => {
    setSelected((current) =>
      current.includes(pupilId) ? current.filter((id) => id !== pupilId) : [...current, pupilId],
    );
  };

  const handleBulkUnenroll = () => {
    if (selected.length === 0) return;
    startTransition(async () => {
      for (const pupilId of selected) {
        const formData = new FormData();
        formData.set("pupilId", pupilId);
        formData.set("endsOn", defaultDate);
        const result = await unenrollPupilAction(null, formData);
        if (!result.ok) {
          toast.error(formError, { duration: PRODUCT_TOAST_DURATION_MS });
          return;
        }
      }
      toast.success(messages.toastUnenrolled, { duration: PRODUCT_TOAST_DURATION_MS });
      setSelected([]);
    });
  };

  return (
    <>
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      {canMutate ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm">
            <Checkbox
              checked={allSelected}
              onCheckedChange={() => toggleAll()}
              disabled={pending || pupils.length === 0}
            />
            {messages.selectAll}
          </label>
          <Button
            type="button"
            variant="destructive"
           
            className="min-h-11"
            disabled={pending || selected.length === 0}
            aria-busy={pending}
            onClick={handleBulkUnenroll}
          >
            {fillMessage(messages.removeSelected, { count: selected.length })}
          </Button>
        </div>
      ) : null}
      <ul className="divide-y divide-line">
        {pupils.map((row) => (
          <li key={row.pupilId} className="flex flex-wrap items-center gap-3 px-5 py-3 sm:flex-nowrap">
              {canMutate ? (
                <Checkbox
                  checked={selected.includes(row.pupilId)}
                  onCheckedChange={() => toggleOne(row.pupilId)}
                  disabled={pending}
                  aria-label={fillMessage(messages.selectPupil, { name: row.displayName })}
                />
              ) : null}
            <div className="min-w-0 flex-1 basis-3/4 sm:basis-auto">
              <ContentText className="truncate font-medium text-ink">{row.displayName}</ContentText>
              <ContentText tone="secondary" className="text-sm">
                {fillMessage(messages.enrolledSince, { date: row.enrolledSinceIso })}
              </ContentText>
            </div>
            <StatusText className="text-xs sm:shrink-0 sm:text-sm" tone={row.isLegacyPending || !row.hasConsent ? "warn" : "ok"}>
              {row.isLegacyPending
                ? messages.consentNoLegacy
                : row.hasConsent
                  ? messages.consentYes
                  : messages.consentNo}
            </StatusText>
            <PupilBirthDateDialog
              pupilId={row.pupilId}
              birthDateIso={row.birthDateIso}
              canEdit={canMutate}
              maxDateIso={maxBirthDateIso}
              dateFieldCopy={dateFieldCopy}
              closeLabel={closeLabel}
              messages={messages}
              dictionaries={dictionaries}
              formError={formError}
            />
          </li>
        ))}
      </ul>
      {canMutate && addCandidates.length > 0 ? (
        <form action={enrollAction} className="flex flex-wrap items-end gap-3 border-t border-line px-5 py-3">
          <input type="hidden" name="gradeId" value={gradeId} />
          <input type="hidden" name="startsOn" value={defaultDate} />
          <label className="grid min-w-[12rem] flex-1 gap-1 text-sm">
            <span>{messages.addPupilLabel}</span>
            <FormSelect
              name="pupilId"
              required
              disabled={pending}
              placeholder={messages.addPupilPlaceholder}
              options={addCandidates.map((candidate) => ({
                value: candidate.pupilId,
                label: `${candidate.displayName}${
                  candidate.isLegacyPending
                    ? ` (${messages.consentNoLegacy})`
                    : !candidate.hasConsent
                      ? ` (${messages.consentNo})`
                      : ""
                }`,
                disabled: !candidate.hasConsent,
              }))}
            />
          </label>
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {pending ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : null}
            {messages.addPupilSubmit}
          </Button>
        </form>
      ) : null}
    </div>
    <ContentText tone="secondary" className="mt-3 text-sm">
      {messages.unenrollHint}
    </ContentText>
    </>
  );
};
