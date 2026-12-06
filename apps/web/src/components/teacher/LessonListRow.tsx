import { LESSON_KIND } from "@sunschool/domain";
import { ChevronRightIcon, CircleCheckIcon } from "lucide-react";
import { ContentText, NumberDisplay } from "@/components/atoms";
import { StatusText } from "@/components/ui/status-text";
import { CustomLink } from "@/components/ui/custom-link";
import type { LessonListRowView } from "@/data/lessons/build-lesson-list-row-views.server";
import { fillMessage } from "@/lib/messages/fill-message";
import type { TeacherLessonScreensMessages } from "@/lib/messages/teacher-lesson-screens-messages";

type LessonListRowProps = {
  row: LessonListRowView;
  messages: TeacherLessonScreensMessages;
  progressCountsTemplate: string;
};

export const LessonListRow = ({
  row,
  messages,
  progressCountsTemplate,
}: LessonListRowProps) => {
  const checkedCount = Math.min(row.checkedCount, row.totalPupils);
  const isReview = row.kind === LESSON_KIND.REVIEW;
  const isFullyChecked = row.totalPupils > 0 && checkedCount >= row.totalPupils;
  const progressPercent = row.totalPupils > 0 ? Math.round((checkedCount / row.totalPupils) * 100) : 0;

  const secondaryLine = isReview ? messages.listReviewSubline : row.verseRefsLabel;

  return (
    <CustomLink
      href={`/lessons/${row.lessonId}`}
      className="grid w-full grid-cols-1 gap-stack p-card text-left transition-colors hover:bg-paper/70 sm:grid-cols-[9rem_minmax(0,1fr)_auto] sm:items-center"
    >
      <span className="sm:col-start-1">
        <NumberDisplay size="kpi" className="whitespace-nowrap leading-none">
          {row.lessonDateShortLabel}
        </NumberDisplay>
      </span>
      <span className="min-w-0 sm:col-start-2">
        <ContentText className="font-medium text-ink">
          {messages.listRowTitle(row.ordinal, row.title)}
          {isReview ? (
            <span className="ml-2 rounded-md bg-paper px-1.5 py-px align-middle text-xs font-medium text-ink-2 ring-1 ring-line">
              {messages.listReviewBadge}
            </span>
          ) : null}
        </ContentText>
        {secondaryLine ? (
          <ContentText tone="secondary" className="mt-0.5 block text-sm">
            {secondaryLine}
          </ContentText>
        ) : null}
      </span>
      <span className="flex items-center justify-between gap-4 sm:justify-end">
        {row.totalPupils > 0 ? (
          <span className="flex shrink-0 items-center gap-chip text-sm tabular-nums text-ink-2">
            {isFullyChecked ? <CircleCheckIcon aria-hidden className="size-4 text-ok" /> : null}
            <span>{fillMessage(progressCountsTemplate, { checked: checkedCount, total: row.totalPupils })}</span>
            <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-line">
              <span
                className={isFullyChecked ? "block h-full bg-ok" : "block h-full bg-cobalt-ink"}
                style={{ width: `${progressPercent}%` }}
              />
            </span>
          </span>
        ) : (
          <StatusText tone="neutral" className="shrink-0 text-sm">
            {messages.checkNotStarted}
          </StatusText>
        )}
        <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-muted" />
      </span>
    </CustomLink>
  );
};
