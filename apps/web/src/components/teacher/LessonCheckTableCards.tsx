"use client";

import { LESSON_KIND, type LessonKind, type LessonVerseToRecite, type ScoringSnapshot } from "@sunschool/domain";
import { NumberDisplay } from "@/components/atoms";
import { ContentText } from "@/components/atoms";
import { ScoreCell } from "@/components/ui/score-cell";
import { StatusText } from "@/components/ui/status-text";
import { CustomLink } from "@/components/ui/custom-link";
import { LateBadge } from "@/components/teacher/LateBadge";
import { LessonLeaderMark } from "@/components/teacher/LessonLeaderMark";
import { LessonCheckPressToggle } from "@/components/teacher/LessonCheckPressToggle";
import type { CheckLessonMarksActions } from "@/components/teacher/CheckLessonMarksHost.client";
import { CheckPupilMarksInline } from "@/components/teacher/CheckPupilMarksInline.client";
import type { CheckLessonPupilMarks } from "@/lib/achievements/check-lesson-marks-types";
import type { LessonTablePupilRow } from "@/data/checks/load-lesson-table-page.server";
import { formatLessonCheckRowTotal } from "@/lib/check/lesson-check-row-total-display";
import type { TeacherCheckMessages } from "@/lib/messages/teacher-check-messages";
import { fillMessage } from "@/lib/messages/fill-message";
import { cn } from "@/lib/utils";

type LessonCheckTableCardsProps = {
  rows: readonly LessonTablePupilRow[];
  lessonId: string;
  lessonKind: LessonKind;
  scoring: ScoringSnapshot;
  hasTest: boolean;
  versesToRecite: readonly LessonVerseToRecite[];
  readOnly: boolean;
  busyCells: ReadonlySet<string>;
  conflictIds: ReadonlySet<string>;
  /** Lesson leaders (check flow spec §5.2в). */
  topScorerIds: ReadonlySet<string>;
  pending: boolean;
  messages: TeacherCheckMessages;
  openCellKey: string | null;
  onOpenCellKeyChange: (key: string | null) => void;
  onPresentChange: (pupilId: string, present: boolean) => void;
  onSingingChange: (pupilId: string, singing: boolean) => void;
  onTestScoreChange: (pupilId: string, score: number | null) => void;
  onNotebookScoreChange: (pupilId: string, score: number | null) => void;
  onVerseScoreChange: (pupilId: string, lessonVerseId: string, score: number | null) => void;
  marksActions: Pick<CheckLessonMarksActions, "openAward" | "openPenalty">;
  getPupilMarks: (pupilId: string) => CheckLessonPupilMarks | null;
};

export const LessonCheckTableCards = ({
  rows,
  lessonId,
  lessonKind,
  scoring,
  hasTest,
  versesToRecite,
  readOnly,
  busyCells,
  conflictIds,
  topScorerIds,
  pending,
  messages,
  openCellKey,
  onOpenCellKeyChange,
  onPresentChange,
  onSingingChange,
  onTestScoreChange,
  onNotebookScoreChange,
  onVerseScoreChange,
  marksActions,
  getPupilMarks,
}: LessonCheckTableCardsProps) => (
  <ul className="space-y-chip" aria-busy={pending}>
    {rows.map((row, index) => {
      const hasConflict = conflictIds.has(row.pupilId);
      const isTopScorer = topScorerIds.has(row.pupilId);
      const statusLabel = !row.homeworkChecked
        ? messages.tableLegendUnchecked
        : !row.present
          ? messages.tableLegendAbsent
          : null;
      const totalDisplay = formatLessonCheckRowTotal(row, lessonKind, versesToRecite, scoring);
      return (
        <li
          key={row.pupilId}
          className={cn(
            "rounded-xl border border-line bg-card p-card-sm",
            isTopScorer && "border-l-4 border-l-gold bg-gold-soft",
            hasConflict && "ring-2 ring-danger ring-inset",
          )}
        >
          <div className="flex items-start gap-2">
            <span className={cn("w-6 pt-0.5 text-sm tabular-nums", isTopScorer ? "text-ink-2" : "text-muted-foreground")}>
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <CustomLink
                href={`/lessons/${lessonId}/check?pupil=${row.pupilId}`}
                className="inline-block max-w-full truncate align-bottom font-medium text-cobalt-ink"
              >
                {row.displayName}
              </CustomLink>
              {isTopScorer ? <LessonLeaderMark label={messages.topScorer} /> : null}
              <span className="mt-0.5 flex flex-wrap items-center gap-2">
                {statusLabel ? (
                  <StatusText tone={!row.homeworkChecked ? "warn" : "neutral"}>{statusLabel}</StatusText>
                ) : null}
                {row.late ? <LateBadge label={messages.lateSubmitted} plain={isTopScorer} /> : null}
              </span>
            </div>
            <NumberDisplay className="font-display text-lg tabular-nums">{totalDisplay}</NumberDisplay>
          </div>
          <div className="mt-2 flex gap-chip">
            <div className="flex flex-1 items-center gap-2">
              <ContentText tone="secondary" className="text-sm">{messages.presentLabel}</ContentText>
              <LessonCheckPressToggle
                pressed={row.present}
                label={`${messages.presentLabel}: ${row.displayName}`}
                disabled={readOnly}
                busy={busyCells.has(`${row.pupilId}:present`)}
                size="touch"
                onPressedChange={(present) => onPresentChange(row.pupilId, present)}
              />
            </div>
            <div className="flex flex-1 items-center gap-2">
              <ContentText tone="secondary" className="text-sm">{messages.singingLabel}</ContentText>
              <LessonCheckPressToggle
                pressed={row.singing}
                label={`${messages.singingLabel}: ${row.displayName}`}
                disabled={readOnly}
                busy={busyCells.has(`${row.pupilId}:singing`)}
                size="touch"
                onPressedChange={(singing) => onSingingChange(row.pupilId, singing)}
              />
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-stack gap-y-chip">
            {versesToRecite.map((verse) => (
              <div key={verse.lessonVerseId} className="space-y-hint">
                <ContentText tone="secondary" className="text-sm">
                  {fillMessage(messages.verseLabel, { position: verse.position })}
                  {" · "}
                  {messages.tableScaleVerse}
                </ContentText>
                <ScoreCell
                  mode="verse"
                  max={2}
                  value={row.verseScores[verse.lessonVerseId] ?? null}
                  notRatedLabel={messages.scoreNotRated}
                  cellKey={`${row.pupilId}:verse:${verse.lessonVerseId}`}
                  openCellKey={openCellKey}
                  onOpenCellKeyChange={onOpenCellKeyChange}
                  aria-label={`${fillMessage(messages.verseLabel, { position: verse.position })}: ${row.displayName}`}
                  disabled={readOnly}
                  aria-busy={busyCells.has(`${row.pupilId}:verse:${verse.lessonVerseId}`)}
                  onValueChange={(score) => onVerseScoreChange(row.pupilId, verse.lessonVerseId, score)}
                />
              </div>
            ))}
            {hasTest ? (
              <div className="space-y-hint">
                <ContentText tone="secondary" className="text-sm">
                  {lessonKind === LESSON_KIND.REVIEW ? messages.readingTestLabel : messages.testLabel} · {messages.tableScaleTen}
                </ContentText>
                <ScoreCell
                  mode="pad"
            plainTone={isTopScorer}
                  max={10}
                  value={row.testScore}
                  notRatedLabel={messages.scoreNotRated}
                  cellKey={`${row.pupilId}:test`}
                  openCellKey={openCellKey}
                  onOpenCellKeyChange={onOpenCellKeyChange}
                  aria-label={`${lessonKind === LESSON_KIND.REVIEW ? messages.readingTestLabel : messages.testLabel}: ${row.displayName}`}
                  disabled={readOnly}
                  aria-busy={busyCells.has(`${row.pupilId}:test`)}
                  onValueChange={(score) => onTestScoreChange(row.pupilId, score)}
                />
              </div>
            ) : null}
            <div className="space-y-hint">
              <ContentText tone="secondary" className="text-sm">
                {messages.notebookLabel} · {messages.tableScaleTen}
              </ContentText>
              <ScoreCell
                mode="pad"
            plainTone={isTopScorer}
                max={10}
                value={row.notebookScore}
                notRatedLabel={messages.scoreNotRated}
                cellKey={`${row.pupilId}:notebook`}
                openCellKey={openCellKey}
                onOpenCellKeyChange={onOpenCellKeyChange}
                aria-label={`${messages.notebookLabel}: ${row.displayName}`}
                disabled={readOnly}
                aria-busy={busyCells.has(`${row.pupilId}:notebook`)}
                onValueChange={(score) => onNotebookScoreChange(row.pupilId, score)}
              />
            </div>
          </div>
          {hasConflict ? (
            <p className="mt-2 text-sm text-danger">{messages.conflictTitle}</p>
          ) : null}
          {(() => {
            const pupilMarks = getPupilMarks(row.pupilId);
            return pupilMarks ? (
              <CheckPupilMarksInline
                pupilId={row.pupilId}
                pupilName={row.displayName}
                pupilMarks={pupilMarks}
                messages={messages}
                actions={marksActions}
                variant="card"
              />
            ) : null;
          })()}
        </li>
      );
    })}
  </ul>
);
