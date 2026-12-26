"use client";

import { CheckIcon, ExternalLinkIcon, FileSpreadsheetIcon } from "lucide-react";
import { LESSON_KIND } from "@sunschool/domain";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Banner } from "@/components/patterns/Banner";
import { EmptyState } from "@/components/patterns/EmptyState";
import { PageHeader } from "@/components/patterns/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CustomLink } from "@/components/ui/custom-link";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CheckProgress } from "@/components/teacher/CheckProgress";
import { LessonCheckTableCards } from "@/components/teacher/LessonCheckTableCards";
import { CheckLessonMarksHost } from "@/components/teacher/CheckLessonMarksHost.client";
import { LessonCheckTableFilters } from "@/components/teacher/LessonCheckTableFilters";
import { LessonCheckTableRow } from "@/components/teacher/LessonCheckTableRow";
import { LessonTableFinishCheck } from "@/components/teacher/LessonTableFinishCheck";
import { findLessonTopScorerIds } from "@/lib/check/lesson-top-scorers";
import { formatLessonCheckRowTotal } from "@/lib/check/lesson-check-row-total-display";
import { useLessonCheckTable } from "@/components/teacher/use-lesson-check-table";
import type { LessonTablePageData } from "@/data/checks/load-lesson-table-page.server";
import type { Dictionary } from "@/lib/messages/get-dictionary";
import type { TeacherAchievementsMessages } from "@/lib/messages/teacher-achievements-messages";
import type { TeacherCheckMessages } from "@/lib/messages/teacher-check-messages";
import { fillMessage } from "@/lib/messages/fill-message";
import { useLgUp } from "@/lib/ui/use-lg-up";
import { cn } from "@/lib/utils";

type LessonCheckTableProps = {
  data: Extract<LessonTablePageData, { kind: "page" }>;
  lessonDescription: string;
  lessonDateLabel: string;
  messages: TeacherCheckMessages;
  achievementMessages: TeacherAchievementsMessages;
  dictionaries: Record<string, Dictionary>;
  /** Server-rendered verse texts accordion (check flow spec §5.2б). */
  versesAccordion?: ReactNode;
};

export const LessonCheckTable = ({
  data,
  lessonDescription,
  lessonDateLabel,
  messages,
  achievementMessages,
  dictionaries,
  versesAccordion = null,
}: LessonCheckTableProps) => {
  const table = useLessonCheckTable({
    lessonId: data.lessonId,
    lessonKind: data.lessonKind,
    lessonStatus: data.lessonStatus,
    canMutate: data.canMutate,
    yearClosed: data.yearClosed,
    isAdmin: data.isAdmin,
    versesToRecite: data.versesToRecite,
    scoring: data.scoring,
    initialPupils: data.pupils,
    messages,
    dictionaries,
  });

  const lgUp = useLgUp();
  const [openCellKey, setOpenCellKey] = useState<string | null>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const [stickyTableHead, setStickyTableHead] = useState(true);

  useEffect(() => {
    if (!lgUp) return;
    const node = tableScrollRef.current;
    if (!node) return;
    const sync = () => setStickyTableHead(node.scrollWidth <= node.clientWidth);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, [lgUp, data.pupils.length, data.versesToRecite.length]);

  if (data.pupils.length === 0) {
    return (
      <EmptyState
        title={messages.emptyRosterTitle}
        description={messages.emptyRosterDescription}
        action={
          <Button render={<CustomLink href="/group" />}>{messages.emptyRosterAction}</Button>
        }
      />
    );
  }

  const subtitle = lessonDescription;
  const counts = `${fillMessage(messages.tableCountPresent, { count: table.stats.present })} · ${fillMessage(messages.tableCountUnchecked, { count: table.stats.unchecked })} · ${fillMessage(messages.tableProgressHeader, { checked: table.stats.checked, total: table.stats.total })}`;
  const workSpan = (data.hasTest ? 1 : 0) + 2;
  const topScorerIds = findLessonTopScorerIds(
    table.rows.map((row) => ({
      pupilId: row.pupilId,
      homeworkChecked: row.homeworkChecked,
      total: formatLessonCheckRowTotal(row, data.lessonKind, data.versesToRecite, data.scoring),
    })),
  );

  return (
    <CheckLessonMarksHost
      lessonMarks={data.lessonMarks}
      lessonSubtitle={subtitle}
      lessonDateLabel={lessonDateLabel}
      messages={messages}
      achievementMessages={achievementMessages}
      dictionaries={dictionaries}
      formError={messages.formError}
    >
      {(marksActions) => (
    <div className="min-w-0 space-y-4">
      <header className="space-y-1">
        <CustomLink href={`/lessons/${data.lessonId}`} className="inline-flex min-h-8 items-center text-sm text-cobalt-ink">
          {messages.linkLesson}
        </CustomLink>
      </header>
      <PageHeader
        title={messages.tablePageTitle}
        description={subtitle}
        actions={
          <>
            {table.canFinish ? (
              <LessonTableFinishCheck
                label={messages.completeCheck}
                pendingLabel={messages.tableFinishing}
                finishing={table.finishing}
                disabled={table.cellsBusy}
                onFinish={table.finishCheck}
                note={messages.tableAchievementsNote}
                hintTerm={messages.tableAchievementsTerm}
                hint={messages.tableAchievementsHint}
                hintAriaLabel={fillMessage(messages.termHintAriaLabel, {
                  term: messages.tableAchievementsTerm,
                })}
              />
            ) : null}
            <Button
              variant={table.canFinish ? "outline" : "default"}
              render={<CustomLink href={`/lessons/${data.lessonId}/check`} />}
            >
              <CheckIcon className="size-4" aria-hidden />
              {messages.tableLinkSequential}
            </Button>
            <Button
        variant="outline"
        aria-label={messages.sheetOpenAria}
        render={<CustomLink href={`/lessons/${data.lessonId}/sheet`} target="_blank" rel="noopener noreferrer" />}
      >
        <FileSpreadsheetIcon className="size-4" aria-hidden />
        {messages.sheetOpen}
        <ExternalLinkIcon className="size-4 text-muted-foreground" aria-hidden />
      </Button>
          </>
        }
      />

      {data.yearClosed && !data.isAdmin ? (
        <Banner tone="warning" title={messages.yearClosedTitle}>
          <p>{messages.yearClosedDescription}</p>
        </Banner>
      ) : null}

      {table.lessonCorrection ? (
        <Banner tone="warning" title={messages.correctionBanner} />
      ) : null}

      <CheckProgress
        checked={table.stats.checked}
        total={table.stats.total}
        label={counts}
        fractionTemplate={messages.progressFraction}
      />

      {versesAccordion}

      <LessonCheckTableFilters
        filterPresent={table.filterPresent}
        filterUnchecked={table.filterUnchecked}
        allLabel={messages.tableFilterAll}
        presentLabel={messages.tableFilterPresent}
        uncheckedLabel={messages.tableFilterUnchecked}
        pending={table.pending}
        onAll={table.resetFilters}
        onPresent={table.setFilterPresent}
        onUnchecked={table.setFilterUnchecked}
      />

      {lgUp ? (
        <Card className="min-w-0">
          <div ref={tableScrollRef} className="min-w-0 overflow-x-auto">
            <Table>
              <TableHeader
                className={cn(stickyTableHead && "[&_tr]:sticky [&_tr]:top-0 [&_tr]:z-[1] [&_tr]:bg-card")}
              >
                <TableRow>
                  <TableHead scope="col" rowSpan={2} className="w-12 pl-4 whitespace-normal">{messages.tableColumnNumber}</TableHead>
                  <TableHead scope="col" rowSpan={2} className="sticky left-0 z-10 bg-card whitespace-normal">{messages.tableColumnPupil}</TableHead>
                  <TableHead scope="col" rowSpan={2} className="whitespace-normal px-2 text-center">{messages.presentLabel}</TableHead>
                  {data.versesToRecite.length > 0 ? (
                    <TableHead scope="colgroup" colSpan={data.versesToRecite.length} className="whitespace-normal px-2 text-center">
                      {messages.tableGroupMemory}
                    </TableHead>
                  ) : null}
                  <TableHead scope="colgroup" colSpan={workSpan} className="whitespace-normal px-2 text-center">
                    {messages.tableGroupWork}
                  </TableHead>
                  <TableHead scope="col" rowSpan={2} className="sticky right-0 z-10 bg-card px-2 text-right whitespace-normal">
                    {messages.tableGroupTotal}
                  </TableHead>
                </TableRow>
                <TableRow>
                  {data.versesToRecite.map((verse) => (
                    <TableHead key={verse.lessonVerseId} scope="col" className="whitespace-normal px-2 text-center">
                      {fillMessage(messages.verseLabel, { position: verse.position })}
                      <span className="block text-xs font-normal">{messages.tableScaleVerse}</span>
                    </TableHead>
                  ))}
                  {data.hasTest ? (
                    <TableHead scope="col" className="whitespace-normal px-2 text-center">
                      {data.lessonKind === LESSON_KIND.REVIEW ? messages.readingTestLabel : messages.testLabel}
                      <span className="block text-xs font-normal">{messages.tableScaleTen}</span>
                    </TableHead>
                  ) : null}
                  <TableHead scope="col" className="whitespace-normal px-2 text-center">
                    {messages.notebookLabel}
                    <span className="block text-xs font-normal">{messages.tableScaleTen}</span>
                  </TableHead>
                  <TableHead scope="col" className="whitespace-normal px-2 text-center">{messages.singingLabel}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.map((row, index) => (
                  <LessonCheckTableRow
                    key={row.pupilId}
                    index={index}
                    row={row}
                    lessonId={data.lessonId}
                    lessonKind={data.lessonKind}
                    scoring={data.scoring}
                    hasTest={data.hasTest}
                    versesToRecite={data.versesToRecite}
                    readOnly={table.readOnly}
                    busyCells={table.busyCells}
                    hasConflict={table.conflictIds.has(row.pupilId)}
                    isTopScorer={topScorerIds.has(row.pupilId)}
                    messages={messages}
                    openCellKey={openCellKey}
                    onOpenCellKeyChange={setOpenCellKey}
                    onPresentChange={(present) => table.mutatePresent(row.pupilId, present)}
                    onSingingChange={(singing) => table.mutateSinging(row.pupilId, singing)}
                    onTestScoreChange={(score) => table.mutateTestScore(row.pupilId, score)}
                    onNotebookScoreChange={(score) => table.mutateNotebookScore(row.pupilId, score)}
                    onVerseScoreChange={(lessonVerseId, score) =>
                      table.mutateVerseScore(row.pupilId, lessonVerseId, score)
                    }
                    marksActions={marksActions}
                    pupilMarks={marksActions.getPupilMarks(row.pupilId)}
                  />
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      ) : (
        <LessonCheckTableCards
          rows={table.rows}
          lessonId={data.lessonId}
          lessonKind={data.lessonKind}
          scoring={data.scoring}
          hasTest={data.hasTest}
          versesToRecite={data.versesToRecite}
          readOnly={table.readOnly}
          busyCells={table.busyCells}
          conflictIds={table.conflictIds}
          topScorerIds={topScorerIds}
          pending={table.pending}
          messages={messages}
          openCellKey={openCellKey}
          onOpenCellKeyChange={setOpenCellKey}
          onPresentChange={table.mutatePresent}
          onSingingChange={table.mutateSinging}
          onTestScoreChange={table.mutateTestScore}
          onNotebookScoreChange={table.mutateNotebookScore}
          onVerseScoreChange={table.mutateVerseScore}
          marksActions={marksActions}
          getPupilMarks={marksActions.getPupilMarks}
        />
      )}

      <p className="text-sm text-muted-foreground">{messages.tableFootnote}</p>
    </div>
      )}
    </CheckLessonMarksHost>
  );
};
