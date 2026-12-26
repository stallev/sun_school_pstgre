import "server-only";
import {
  ACADEMIC_YEAR_STATUS,
  AUDIT_ACTION,
  AUDIT_ENTITY_TYPE,
  AUDIT_SOURCE,
  computeLate,
  computePoints,
  buildScoringSnapshot,
  LESSON_KIND,
  LESSON_STATUS,
  nextLessonDate,
  MUTATION_ERROR_CODES,
  SCORE_SOURCE,
  type CorrectCheckInput,
  type LessonKind,
  type MutationErr,
  type MutationResult,
  type OverrideVerseScoreInput,
  type SaveCheckedInput,
  type SavePartialCheckInput,
  type VerseScoreInput,
} from "@sunschool/domain";
import { Prisma, writeAudit, type DbReader } from "@sunschool/db";
import { maybeEvaluatePupilAchievements } from "../achievements/evaluate-pupil";
import { isMutationErr } from "../access/access-admin-guards.server";
import {
  assertLessonActorForExisting,
  assertLessonDateInActiveYear,
  lessonDateToIso,
  loadLessonInOrganization,
  lockLessonYearAndAssertActive,
} from "../lessons/lesson-shared.server";
import { lockPupilRow } from "../school/school-pupil-shared.server";
import { loadAcademicYearForOrganization, lockAcademicYearRow } from "../school/school-year-guards.server";
import { recomputeYearSnapshotsOnCorrection } from "../analytics/years/recompute-year-snapshots";
import type { YearSnapshotCacheTargets } from "../analytics/years/create-year-snapshots";

type Tx = Prisma.TransactionClient;

const APP_SETTING_SCHOOL_TIMEZONE_KEY = "school_timezone";
const DEFAULT_SCHOOL_TIMEZONE = "Europe/Moscow";

export const HOMEWORK_SCORE_EVENT_FIELD = {
  PRESENT: "present",
  TEST_SCORE: "test_score",
  NOTEBOOK_SCORE: "notebook_score",
  SINGING: "singing",
} as const;

export const verseScoreEventField = (lessonVerseId: string): string => `verse:${lessonVerseId}`;

const isScoringEventField = (field: string): boolean =>
  field === HOMEWORK_SCORE_EVENT_FIELD.TEST_SCORE ||
  field === HOMEWORK_SCORE_EVENT_FIELD.NOTEBOOK_SCORE ||
  field === HOMEWORK_SCORE_EVENT_FIELD.SINGING ||
  field.startsWith("verse:");

const valuesEqual = (left: unknown, right: unknown): boolean =>
  JSON.stringify(left) === JSON.stringify(right);

type CheckRow = {
  id: string;
  lessonId: string;
  pupilId: string;
  present: boolean;
  homeworkChecked: boolean;
  testScore: number | null;
  notebookScore: number | null;
  singing: boolean;
  comment: string | null;
  updatedAt: Date;
};

export type SaveCheckMode = "partial" | "checked";

export type CheckSaveInput = SavePartialCheckInput | SaveCheckedInput;

async function loadSchoolTimeZone(db: DbReader): Promise<string> {
  const row = await db.appSetting.findUnique({
    where: { key: APP_SETTING_SCHOOL_TIMEZONE_KEY },
    select: { value: true },
  });
  const value = row?.value;
  return typeof value === "string" && value.length > 0 ? value : DEFAULT_SCHOOL_TIMEZONE;
}

export async function loadCheckSchoolTimeZone(db: DbReader): Promise<string> {
  return loadSchoolTimeZone(db);
}

type ScoreEventRow = {
  checkId: string;
  field: string;
  value: Prisma.InputJsonValue | typeof Prisma.DbNull;
  setAt: Date;
  setById: string;
};

type ScoreEventCollector = {
  queue: (checkId: string, field: string, value: unknown) => void;
  flush: (tx: Tx) => Promise<void>;
};

const createScoreEventCollector = (actorUserId: string, setAt: Date): ScoreEventCollector => {
  const pending: ScoreEventRow[] = [];
  return {
    queue(checkId: string, field: string, value: unknown) {
      pending.push({
        checkId,
        field,
        value:
          value === undefined || value === null
            ? Prisma.DbNull
            : (value as Prisma.InputJsonValue),
        setAt,
        setById: actorUserId,
      });
    },
    async flush(tx: Tx) {
      if (pending.length === 0) return;
      await tx.homeworkScoreEvent.createMany({ data: pending });
    },
  };
};

async function assertPupilOnLesson(
  tx: Tx,
  pupilId: string,
  lesson: { gradeId: string; academicYearId: string; lessonDate: Date },
): Promise<MutationErr | null> {
  const enrollment = await tx.enrollment.findFirst({
    where: {
      pupilId,
      gradeId: lesson.gradeId,
      academicYearId: lesson.academicYearId,
      startsOn: { lte: lesson.lessonDate },
      OR: [{ endsOn: null }, { endsOn: { gte: lesson.lessonDate } }],
    },
    select: { id: true },
  });
  if (!enrollment) {
    return { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" };
  }
  return null;
}

async function lockPupilForHomeworkCheck(tx: Tx, pupilId: string): Promise<MutationErr | null> {
  const locked = await lockPupilRow(tx, pupilId);
  if (!locked) {
    return { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" };
  }
  return null;
}

async function lockHomeworkCheckByLessonPupil(
  tx: Tx,
  lessonId: string,
  pupilId: string,
): Promise<CheckRow | null> {
  const rows = await tx.$queryRaw<CheckRow[]>`
    SELECT id, lesson_id AS "lessonId", pupil_id AS "pupilId", present,
           homework_checked AS "homeworkChecked", test_score AS "testScore",
           notebook_score AS "notebookScore", singing, comment, updated_at AS "updatedAt"
    FROM homework_check
    WHERE lesson_id = ${lessonId}::uuid AND pupil_id = ${pupilId}::uuid
    FOR UPDATE
  `;
  return rows[0] ?? null;
}

async function loadVerseScoreMap(tx: Tx, checkId: string): Promise<Map<string, number | null>> {
  const rows = await tx.homeworkVerseScore.findMany({
    where: { checkId },
    select: { lessonVerseId: true, score: true },
  });
  return new Map(rows.map((row) => [row.lessonVerseId, row.score]));
}

async function computeLateForCheck(
  tx: Tx,
  checkId: string,
  nextLessonDateIso: string | null,
  schoolTimeZone: string,
): Promise<boolean> {
  const events = await tx.homeworkScoreEvent.findMany({
    where: { checkId },
    select: { field: true, setAt: true },
  });
  for (const event of events) {
    if (!isScoringEventField(event.field)) continue;
    if (computeLate(event.setAt, nextLessonDateIso, schoolTimeZone)) {
      return true;
    }
  }
  return false;
}

async function applyVerseScores(
  tx: Tx,
  checkId: string,
  actorUserId: string,
  verseScores: VerseScoreInput[] | undefined,
  existing: Map<string, number | null>,
  setAt: Date,
  events: ScoreEventCollector,
): Promise<boolean> {
  if (!verseScores) return false;
  let changed = false;
  const nullVerseIds: string[] = [];
  const creates: Prisma.HomeworkVerseScoreCreateManyInput[] = [];
  const updates: { lessonVerseId: string; score: number }[] = [];

  for (const row of verseScores) {
    const previous = existing.get(row.lessonVerseId) ?? null;
    if (valuesEqual(previous, row.score)) continue;
    changed = true;
    events.queue(checkId, verseScoreEventField(row.lessonVerseId), row.score);
    if (row.score === null) {
      nullVerseIds.push(row.lessonVerseId);
      existing.delete(row.lessonVerseId);
    } else if (previous === null || previous === undefined) {
      creates.push({
        checkId,
        lessonVerseId: row.lessonVerseId,
        score: row.score,
        source: SCORE_SOURCE.MANUAL,
        scoredAt: setAt,
        scoredById: actorUserId,
      });
      existing.set(row.lessonVerseId, row.score);
    } else {
      updates.push({ lessonVerseId: row.lessonVerseId, score: row.score });
      existing.set(row.lessonVerseId, row.score);
    }
  }

  if (nullVerseIds.length > 0) {
    await tx.homeworkVerseScore.deleteMany({
      where: { checkId, lessonVerseId: { in: nullVerseIds } },
    });
  }
  if (creates.length > 0) {
    await tx.homeworkVerseScore.createMany({ data: creates });
  }
  for (const row of updates) {
    await tx.homeworkVerseScore.update({
      where: { checkId_lessonVerseId: { checkId, lessonVerseId: row.lessonVerseId } },
      data: {
        score: row.score,
        source: SCORE_SOURCE.MANUAL,
        scoredAt: setAt,
        scoredById: actorUserId,
      },
    });
  }
  return changed;
}

async function applyScalarChanges(
  tx: Tx,
  checkId: string,
  input: CheckSaveInput,
  existing: CheckRow,
  events: ScoreEventCollector,
): Promise<{ changed: boolean; data: Prisma.HomeworkCheckUpdateInput }> {
  const data: Prisma.HomeworkCheckUpdateInput = {};
  let changed = false;

  if (input.present !== undefined && input.present !== existing.present) {
    changed = true;
    data.present = input.present;
    events.queue(checkId, HOMEWORK_SCORE_EVENT_FIELD.PRESENT, input.present);
  }
  if (input.testScore !== undefined && input.testScore !== existing.testScore) {
    changed = true;
    data.testScore = input.testScore;
    events.queue(checkId, HOMEWORK_SCORE_EVENT_FIELD.TEST_SCORE, input.testScore);
  }
  if (input.notebookScore !== undefined && input.notebookScore !== existing.notebookScore) {
    changed = true;
    data.notebookScore = input.notebookScore;
    events.queue(checkId, HOMEWORK_SCORE_EVENT_FIELD.NOTEBOOK_SCORE, input.notebookScore);
  }
  if (input.singing !== undefined && input.singing !== existing.singing) {
    changed = true;
    data.singing = input.singing;
    events.queue(checkId, HOMEWORK_SCORE_EVENT_FIELD.SINGING, input.singing);
  }
  if (input.comment !== undefined && input.comment !== (existing.comment ?? undefined)) {
    changed = true;
    data.comment = input.comment ?? null;
  }

  return { changed, data };
}

function assertReviewLessonScoresAllowed(
  lessonKind: LessonKind,
  hasTest: boolean,
  input: CheckSaveInput,
): MutationErr | null {
  if (lessonKind !== LESSON_KIND.REVIEW) {
    return null;
  }
  const hasTestScore = !hasTest && input.testScore !== undefined && input.testScore !== null;
  const hasVerseScores = input.verseScores !== undefined && input.verseScores.length > 0;
  if (!hasTestScore && !hasVerseScores) {
    return null;
  }
  const fields: Record<string, string> = {};
  if (hasTestScore) {
    fields.testScore = "teacher.check.no_test_on_lesson";
  }
  if (hasVerseScores) {
    fields.verseScores = "teacher.lesson.review_no_verses";
  }
  return {
    ok: false,
    code: MUTATION_ERROR_CODES.VALIDATION,
    message: hasVerseScores ? "teacher.lesson.review_no_verses" : "teacher.check.no_test_on_lesson",
    fields,
  };
}

async function assertReviewTestStillEnabled(
  tx: Tx,
  lesson: { id: string; kind: string },
  organizationId: string,
  input: CheckSaveInput,
): Promise<MutationErr | null> {
  if (lesson.kind !== LESSON_KIND.REVIEW || input.testScore == null) return null;
  // Lesson edits also take the academic year lock before changing the test flag.
  const current = await loadLessonInOrganization(tx, lesson.id, organizationId);
  if (isMutationErr(current)) return current;
  return assertReviewLessonScoresAllowed(current.kind as LessonKind, current.hasTest, input);
}

function assertExpectedUpdatedAt(
  expectedUpdatedAt: string | undefined,
  existing: CheckRow | null,
): MutationErr | null {
  if (!existing) {
    if (expectedUpdatedAt) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.CONFLICT,
        message: "teacher.check.conflict",
      };
    }
    return null;
  }
  if (!expectedUpdatedAt) return null;
  if (existing.updatedAt.toISOString() !== expectedUpdatedAt) {
    return {
      ok: false,
      code: MUTATION_ERROR_CODES.CONFLICT,
      message: "teacher.check.conflict",
    };
  }
  return null;
}

export async function saveCheckInTransaction(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  input: CheckSaveInput,
  mode: SaveCheckMode,
  schoolTimeZone?: string,
): Promise<MutationResult<{ checkId: string; updatedAt: string }>> {
  const lesson = await loadLessonInOrganization(tx, input.lessonId, organizationId);
  if (isMutationErr(lesson)) return lesson;

  const reviewScoresError = assertReviewLessonScoresAllowed(lesson.kind as LessonKind, lesson.hasTest, input);
  if (reviewScoresError) return reviewScoresError;

  const actor = await assertLessonActorForExisting(tx, actorUserId, organizationId, lesson);
  if (isMutationErr(actor)) return actor;

  const lessonDateIso = lessonDateToIso(lesson.lessonDate);
  const year = await lockLessonYearAndAssertActive(tx, lesson.academicYearId, organizationId, lessonDateIso);
  if (isMutationErr(year)) return year;
  const testError = await assertReviewTestStillEnabled(tx, lesson, organizationId, input);
  if (testError) return testError;

  const pupilError = await assertPupilOnLesson(tx, input.pupilId, lesson);
  if (pupilError) return pupilError;

  const pupilLockError = await lockPupilForHomeworkCheck(tx, input.pupilId);
  if (pupilLockError) return pupilLockError;

  const existing = await lockHomeworkCheckByLessonPupil(tx, input.lessonId, input.pupilId);
  const conflict = assertExpectedUpdatedAt(input.expectedUpdatedAt, existing);
  if (conflict) return conflict;

  if (mode === "partial" && existing?.homeworkChecked) {
    return { ok: false, code: MUTATION_ERROR_CODES.FORBIDDEN, message: "common.errors.forbidden" };
  }

  const setAt = new Date();
  const resolvedTimeZone = schoolTimeZone ?? (await loadSchoolTimeZone(tx));
  const scoreEvents = createScoreEventCollector(actorUserId, setAt);

  if (!existing) {
    const created = await tx.homeworkCheck.create({
      data: {
        lessonId: input.lessonId,
        pupilId: input.pupilId,
        present: input.present ?? false,
        homeworkChecked: false,
        testScore: input.testScore ?? null,
        notebookScore: input.notebookScore ?? null,
        singing: input.singing ?? false,
        comment: input.comment ?? null,
        checkedById: actorUserId,
        checkedAt: setAt,
      },
    });
    const verseMap = new Map<string, number | null>();
    if (input.present !== undefined) {
      scoreEvents.queue(created.id, HOMEWORK_SCORE_EVENT_FIELD.PRESENT, input.present);
    }
    if (input.testScore !== undefined) {
      scoreEvents.queue(created.id, HOMEWORK_SCORE_EVENT_FIELD.TEST_SCORE, input.testScore);
    }
    if (input.notebookScore !== undefined) {
      scoreEvents.queue(created.id, HOMEWORK_SCORE_EVENT_FIELD.NOTEBOOK_SCORE, input.notebookScore);
    }
    if (input.singing !== undefined) {
      scoreEvents.queue(created.id, HOMEWORK_SCORE_EVENT_FIELD.SINGING, input.singing);
    }
    await applyVerseScores(
      tx,
      created.id,
      actorUserId,
      input.verseScores,
      verseMap,
      setAt,
      scoreEvents,
    );
    await scoreEvents.flush(tx);

    if (mode === "checked") {
      return finalizeCheckedRecord(
        tx,
        actorUserId,
        input,
        created.id,
        lesson.kind as LessonKind,
        lesson.gradeId,
        lesson.academicYearId,
        lesson.id,
        resolvedTimeZone,
        setAt,
        true,
      );
    }

    const refreshed = await tx.homeworkCheck.findUniqueOrThrow({
      where: { id: created.id },
      select: { id: true, updatedAt: true },
    });
    return { ok: true, data: { checkId: refreshed.id, updatedAt: refreshed.updatedAt.toISOString() } };
  }

  const verseMap = await loadVerseScoreMap(tx, existing.id);
  const scalar = await applyScalarChanges(tx, existing.id, input, existing, scoreEvents);
  const versesChanged = await applyVerseScores(
    tx,
    existing.id,
    actorUserId,
    input.verseScores,
    verseMap,
    setAt,
    scoreEvents,
  );
  await scoreEvents.flush(tx);
  const changed = scalar.changed || versesChanged;

  if (Object.keys(scalar.data).length > 0) {
    await tx.homeworkCheck.update({ where: { id: existing.id }, data: scalar.data });
  }

  if (mode === "partial") {
    const refreshed = await tx.homeworkCheck.findUniqueOrThrow({
      where: { id: existing.id },
      select: { id: true, updatedAt: true },
    });
    return { ok: true, data: { checkId: refreshed.id, updatedAt: refreshed.updatedAt.toISOString() } };
  }

  if (existing.homeworkChecked && !changed) {
    return {
      ok: true,
      data: { checkId: existing.id, updatedAt: existing.updatedAt.toISOString() },
    };
  }

  return finalizeCheckedRecord(
    tx,
    actorUserId,
    input,
    existing.id,
    lesson.kind as LessonKind,
    lesson.gradeId,
    lesson.academicYearId,
    lesson.id,
    resolvedTimeZone,
    setAt,
    changed || !existing.homeworkChecked,
  );
}

async function finalizeCheckedRecord(
  tx: Tx,
  actorUserId: string,
  input: CheckSaveInput,
  checkId: string,
  lessonKind: LessonKind,
  gradeId: string,
  academicYearId: string,
  lessonId: string,
  schoolTimeZone: string,
  checkedAt: Date,
  shouldWriteAudit: boolean,
): Promise<MutationResult<{ checkId: string; updatedAt: string }>> {
  const settings = await tx.gradeSettings.findUnique({
    where: { gradeId_academicYearId: { gradeId, academicYearId } },
    select: {
      useVerses: true,
      useTest: true,
      useNotebook: true,
      useSinging: true,
      maxVersesPerLesson: true,
      weights: true,
    },
  });
  const weightsJson = (settings?.weights ?? {}) as Record<string, number>;
  const snapshot = buildScoringSnapshot({
    useVerses: settings?.useVerses ?? true,
    useTest: settings?.useTest ?? true,
    useNotebook: settings?.useNotebook ?? true,
    useSinging: settings?.useSinging ?? true,
    maxVersesPerLesson: settings?.maxVersesPerLesson ?? 3,
    weights: weightsJson,
  });

  const check = await tx.homeworkCheck.findUniqueOrThrow({
    where: { id: checkId },
    select: {
      present: true,
      testScore: true,
      notebookScore: true,
      singing: true,
      homeworkChecked: true,
      verseScores: { select: { score: true } },
    },
  });

  const verseScores = check.verseScores.map((row) => row.score);
  const pointsTotal = computePoints(
    lessonKind,
    {
      verseScores,
      testScore: check.testScore,
      notebookScore: check.notebookScore,
      singing: check.singing,
    },
    snapshot.weights,
    snapshot.switches,
  );

  const lessons = await tx.lesson.findMany({
    where: { gradeId, academicYearId },
    select: { id: true, lessonDate: true, createdAt: true },
  });
  const nextDate = nextLessonDate(
    lessons.map((row) => ({
      id: row.id,
      lessonDate: lessonDateToIso(row.lessonDate),
      createdAt: row.createdAt.toISOString(),
    })),
    lessonId,
  );
  const late = await computeLateForCheck(tx, checkId, nextDate, schoolTimeZone);

  const updated = await tx.homeworkCheck.update({
    where: { id: checkId },
    data: {
      homeworkChecked: true,
      pointsTotal,
      scoringSnapshot: snapshot,
      late,
      checkedById: actorUserId,
      checkedAt,
      present: input.present ?? check.present,
    },
    select: { id: true, updatedAt: true },
  });

  if (shouldWriteAudit) {
    await writeAudit(tx, {
      actorUserId,
      source: AUDIT_SOURCE.USER,
      entityType: AUDIT_ENTITY_TYPE.HOMEWORK_CHECK,
      entityId: checkId,
      action: AUDIT_ACTION.CHECK_SAVED,
      newValue: { lessonId: input.lessonId, pupilId: input.pupilId },
    });
  }

  return { ok: true, data: { checkId: updated.id, updatedAt: updated.updatedAt.toISOString() } };
}

type CheckCorrectionActorOptions = {
  reason?: string;
  requireClosedYearReason: boolean;
};

async function assertCheckCorrectionActor(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  lesson: { gradeId: string; academicYearId: string; lessonDate: Date },
  options: CheckCorrectionActorOptions,
): Promise<{ mode: "admin" | "teacher" } | MutationErr> {
  const actor = await assertLessonActorForExisting(tx, actorUserId, organizationId, lesson);
  if (isMutationErr(actor)) return actor;

  const lessonDateIso = lessonDateToIso(lesson.lessonDate);
  const locked = await lockAcademicYearRow(tx, lesson.academicYearId);
  if (!locked) {
    return { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" };
  }
  const year = await loadAcademicYearForOrganization(tx, lesson.academicYearId, organizationId);
  if (isMutationErr(year)) return year;

  if (actor.mode === "teacher") {
    const dateError = assertLessonDateInActiveYear(lessonDateIso, year);
    if (dateError) return dateError;
  } else if (year.status === ACADEMIC_YEAR_STATUS.CLOSED && options.requireClosedYearReason) {
    if (!options.reason?.trim()) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.VALIDATION,
        message: "common.errors.reason_required",
        fields: { reason: "common.errors.reason_required" },
      };
    }
  } else if (year.status === ACADEMIC_YEAR_STATUS.ACTIVE) {
    const dateError = assertLessonDateInActiveYear(lessonDateIso, year);
    if (dateError) return dateError;
  }

  return actor;
}

type CheckMutationSuccess = {
  checkId: string;
  updatedAt: string;
  yearSnapshotCache?: YearSnapshotCacheTargets;
};

async function maybeRecomputeClosedYearSnapshots(
  tx: Tx,
  actor: { mode: "admin" | "teacher" },
  lesson: { gradeId: string; academicYearId: string },
  pupilId: string,
  actorUserId: string,
): Promise<YearSnapshotCacheTargets | undefined> {
  if (actor.mode !== "admin") return undefined;
  const year = await tx.academicYear.findUnique({
    where: { id: lesson.academicYearId },
    select: { status: true },
  });
  if (year?.status !== ACADEMIC_YEAR_STATUS.CLOSED) return undefined;

  const result = await recomputeYearSnapshotsOnCorrection(
    tx,
    lesson.academicYearId,
    { gradeId: lesson.gradeId, pupilId },
    actorUserId,
  );
  if (!result.versioned) return undefined;
  return { gradeIds: result.gradeIds, pupilIds: result.pupilIds };
}

async function snapshotCheckFields(
  tx: Tx,
  checkId: string,
  row: CheckRow,
): Promise<Record<string, unknown>> {
  const verseRows = await tx.homeworkVerseScore.findMany({
    where: { checkId },
    select: { lessonVerseId: true, score: true },
  });
  return {
    present: row.present,
    testScore: row.testScore,
    notebookScore: row.notebookScore,
    singing: row.singing,
    comment: row.comment,
    verseScores: verseRows.map((verse) => ({ lessonVerseId: verse.lessonVerseId, score: verse.score })),
  };
}

async function recalculateCheckPointsAndLate(
  tx: Tx,
  checkId: string,
  lessonKind: LessonKind,
  gradeId: string,
  academicYearId: string,
  lessonId: string,
  schoolTimeZone: string,
  checkedAt: Date,
  actorUserId: string,
): Promise<{ id: string; updatedAt: Date }> {
  const settings = await tx.gradeSettings.findUnique({
    where: { gradeId_academicYearId: { gradeId, academicYearId } },
    select: {
      useVerses: true,
      useTest: true,
      useNotebook: true,
      useSinging: true,
      maxVersesPerLesson: true,
      weights: true,
    },
  });
  const weightsJson = (settings?.weights ?? {}) as Record<string, number>;
  const snapshot = buildScoringSnapshot({
    useVerses: settings?.useVerses ?? true,
    useTest: settings?.useTest ?? true,
    useNotebook: settings?.useNotebook ?? true,
    useSinging: settings?.useSinging ?? true,
    maxVersesPerLesson: settings?.maxVersesPerLesson ?? 3,
    weights: weightsJson,
  });

  const check = await tx.homeworkCheck.findUniqueOrThrow({
    where: { id: checkId },
    select: {
      verseScores: { select: { score: true } },
      testScore: true,
      notebookScore: true,
      singing: true,
    },
  });

  const verseScores = check.verseScores.map((row) => row.score);
  const pointsTotal = computePoints(
    lessonKind,
    {
      verseScores,
      testScore: check.testScore,
      notebookScore: check.notebookScore,
      singing: check.singing,
    },
    snapshot.weights,
    snapshot.switches,
  );

  const lessons = await tx.lesson.findMany({
    where: { gradeId, academicYearId },
    select: { id: true, lessonDate: true, createdAt: true },
  });
  const nextDate = nextLessonDate(
    lessons.map((row) => ({
      id: row.id,
      lessonDate: lessonDateToIso(row.lessonDate),
      createdAt: row.createdAt.toISOString(),
    })),
    lessonId,
  );
  const late = await computeLateForCheck(tx, checkId, nextDate, schoolTimeZone);

  return tx.homeworkCheck.update({
    where: { id: checkId },
    data: {
      homeworkChecked: true,
      pointsTotal,
      scoringSnapshot: snapshot,
      late,
      checkedById: actorUserId,
      checkedAt,
    },
    select: { id: true, updatedAt: true },
  });
}

export async function correctCheckInTransaction(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  input: CorrectCheckInput,
  schoolTimeZone?: string,
): Promise<MutationResult<CheckMutationSuccess>> {
  const lesson = await loadLessonInOrganization(tx, input.lessonId, organizationId);
  if (isMutationErr(lesson)) return lesson;

  const reviewScoresError = assertReviewLessonScoresAllowed(lesson.kind as LessonKind, lesson.hasTest, input);
  if (reviewScoresError) return reviewScoresError;

  const actor = await assertCheckCorrectionActor(tx, actorUserId, organizationId, lesson, {
    reason: input.reason,
    requireClosedYearReason: true,
  });
  if (isMutationErr(actor)) return actor;

  const testError = await assertReviewTestStillEnabled(tx, lesson, organizationId, input);
  if (testError) return testError;

  const pupilError = await assertPupilOnLesson(tx, input.pupilId, lesson);
  if (pupilError) return pupilError;

  const existing = await lockHomeworkCheckByLessonPupil(tx, input.lessonId, input.pupilId);
  const conflict = assertExpectedUpdatedAt(input.expectedUpdatedAt, existing);
  if (conflict) return conflict;

  // A completed lesson can still contain pupils who were never checked.
  // Finalize their first check through the normal checked save path.
  if (lesson.status === LESSON_STATUS.CHECK_COMPLETED && !existing?.homeworkChecked) {
    const { reason: _reason, ...fields } = input;
    void _reason;
    return saveCheckInTransaction(
      tx,
      actorUserId,
      organizationId,
      { ...fields, present: input.present ?? existing?.present ?? false },
      "checked",
      schoolTimeZone,
    );
  }

  if (existing && !existing.homeworkChecked) {
    return { ok: false, code: MUTATION_ERROR_CODES.FORBIDDEN, message: "common.errors.forbidden" };
  }

  const setAt = new Date();
  const resolvedTimeZone = schoolTimeZone ?? (await loadSchoolTimeZone(tx));
  const scoreEvents = createScoreEventCollector(actorUserId, setAt);
  const oldSnapshot = existing ? await snapshotCheckFields(tx, existing.id, existing) : null;

  if (!existing) {
    const created = await tx.homeworkCheck.create({
      data: {
        lessonId: input.lessonId,
        pupilId: input.pupilId,
        present: input.present ?? false,
        homeworkChecked: false,
        testScore: input.testScore ?? null,
        notebookScore: input.notebookScore ?? null,
        singing: input.singing ?? false,
        comment: input.comment ?? null,
        checkedById: actorUserId,
        checkedAt: setAt,
      },
    });
    const verseMap = new Map<string, number | null>();
    if (input.present !== undefined) {
      scoreEvents.queue(created.id, HOMEWORK_SCORE_EVENT_FIELD.PRESENT, input.present);
    }
    if (input.testScore !== undefined) {
      scoreEvents.queue(created.id, HOMEWORK_SCORE_EVENT_FIELD.TEST_SCORE, input.testScore);
    }
    if (input.notebookScore !== undefined) {
      scoreEvents.queue(created.id, HOMEWORK_SCORE_EVENT_FIELD.NOTEBOOK_SCORE, input.notebookScore);
    }
    if (input.singing !== undefined) {
      scoreEvents.queue(created.id, HOMEWORK_SCORE_EVENT_FIELD.SINGING, input.singing);
    }
    const versesChanged = await applyVerseScores(
      tx,
      created.id,
      actorUserId,
      input.verseScores,
      verseMap,
      setAt,
      scoreEvents,
    );
    await scoreEvents.flush(tx);
    const hasScalarInput =
      input.present !== undefined ||
      input.testScore !== undefined ||
      input.notebookScore !== undefined ||
      input.singing !== undefined ||
      input.comment !== undefined;
    if (!hasScalarInput && !versesChanged) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.CHECK_NO_CHANGES,
        message: "teacher.check.no_changes",
      };
    }

    const updated = await recalculateCheckPointsAndLate(
      tx,
      created.id,
      lesson.kind as LessonKind,
      lesson.gradeId,
      lesson.academicYearId,
      lesson.id,
      resolvedTimeZone,
      setAt,
      actorUserId,
    );
    const createdRow = await tx.homeworkCheck.findUniqueOrThrow({
      where: { id: created.id },
      select: {
        id: true,
        lessonId: true,
        pupilId: true,
        present: true,
        homeworkChecked: true,
        testScore: true,
        notebookScore: true,
        singing: true,
        comment: true,
        updatedAt: true,
      },
    });
    const newSnapshot = await snapshotCheckFields(tx, created.id, createdRow);
    await writeAudit(tx, {
      actorUserId,
      source: AUDIT_SOURCE.USER,
      entityType: AUDIT_ENTITY_TYPE.HOMEWORK_CHECK,
      entityId: created.id,
      action: AUDIT_ACTION.CHECK_CORRECTED,
      oldValue: oldSnapshot,
      newValue: newSnapshot,
      reason: input.reason ?? null,
    });
    const yearSnapshotCache = await maybeRecomputeClosedYearSnapshots(
      tx,
      actor,
      lesson,
      input.pupilId,
      actorUserId,
    );
    return {
      ok: true,
      data: {
        checkId: updated.id,
        updatedAt: updated.updatedAt.toISOString(),
        yearSnapshotCache,
      },
    };
  }

  const verseMap = await loadVerseScoreMap(tx, existing.id);
  const scalar = await applyScalarChanges(tx, existing.id, input, existing, scoreEvents);
  const versesChanged = await applyVerseScores(
    tx,
    existing.id,
    actorUserId,
    input.verseScores,
    verseMap,
    setAt,
    scoreEvents,
  );
  await scoreEvents.flush(tx);
  const changed = scalar.changed || versesChanged;

  if (!changed) {
    return {
      ok: false,
      code: MUTATION_ERROR_CODES.CHECK_NO_CHANGES,
      message: "teacher.check.no_changes",
    };
  }

  if (Object.keys(scalar.data).length > 0) {
    await tx.homeworkCheck.update({ where: { id: existing.id }, data: scalar.data });
  }

  const refreshedRow = await tx.homeworkCheck.findUniqueOrThrow({
    where: { id: existing.id },
    select: {
      id: true,
      lessonId: true,
      pupilId: true,
      present: true,
      homeworkChecked: true,
      testScore: true,
      notebookScore: true,
      singing: true,
      comment: true,
      updatedAt: true,
    },
  });

  const updated = await recalculateCheckPointsAndLate(
    tx,
    existing.id,
    lesson.kind as LessonKind,
    lesson.gradeId,
    lesson.academicYearId,
    lesson.id,
    resolvedTimeZone,
    setAt,
    actorUserId,
  );
  const newSnapshot = await snapshotCheckFields(tx, existing.id, {
    ...refreshedRow,
    updatedAt: updated.updatedAt,
  });
  await writeAudit(tx, {
    actorUserId,
    source: AUDIT_SOURCE.USER,
    entityType: AUDIT_ENTITY_TYPE.HOMEWORK_CHECK,
    entityId: existing.id,
    action: AUDIT_ACTION.CHECK_CORRECTED,
    oldValue: oldSnapshot,
    newValue: newSnapshot,
    reason: input.reason ?? null,
  });

  const yearSnapshotCache = await maybeRecomputeClosedYearSnapshots(
    tx,
    actor,
    lesson,
    input.pupilId,
    actorUserId,
  );

  await maybeEvaluatePupilAchievements(
    tx,
    actorUserId,
    input.pupilId,
    lesson.academicYearId,
    lesson.gradeId,
  );

  return {
    ok: true,
    data: {
      checkId: updated.id,
      updatedAt: updated.updatedAt.toISOString(),
      yearSnapshotCache,
    },
  };
}

export async function overrideVerseScoreInTransaction(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  input: OverrideVerseScoreInput,
  schoolTimeZone?: string,
): Promise<MutationResult<CheckMutationSuccess>> {
  const lesson = await loadLessonInOrganization(tx, input.lessonId, organizationId);
  if (isMutationErr(lesson)) return lesson;

  const actor = await assertCheckCorrectionActor(tx, actorUserId, organizationId, lesson, {
    requireClosedYearReason: false,
  });
  if (isMutationErr(actor)) return actor;

  const pupilError = await assertPupilOnLesson(tx, input.pupilId, lesson);
  if (pupilError) return pupilError;

  const existing = await lockHomeworkCheckByLessonPupil(tx, input.lessonId, input.pupilId);
  const conflict = assertExpectedUpdatedAt(input.expectedUpdatedAt, existing);
  if (conflict) return conflict;

  if (!existing || !existing.homeworkChecked) {
    return { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" };
  }

  const setAt = new Date();
  const resolvedTimeZone = schoolTimeZone ?? (await loadSchoolTimeZone(tx));
  const scoreEvents = createScoreEventCollector(actorUserId, setAt);
  const verseMap = await loadVerseScoreMap(tx, existing.id);
  const previousScore = verseMap.get(input.lessonVerseId) ?? null;
  if (valuesEqual(previousScore, input.score)) {
    return {
      ok: false,
      code: MUTATION_ERROR_CODES.CHECK_NO_CHANGES,
      message: "teacher.check.no_changes",
    };
  }

  await applyVerseScores(
    tx,
    existing.id,
    actorUserId,
    [{ lessonVerseId: input.lessonVerseId, score: input.score }],
    verseMap,
    setAt,
    scoreEvents,
  );
  await scoreEvents.flush(tx);

  const updated = await recalculateCheckPointsAndLate(
    tx,
    existing.id,
    lesson.kind as LessonKind,
    lesson.gradeId,
    lesson.academicYearId,
    lesson.id,
    resolvedTimeZone,
    setAt,
    actorUserId,
  );

  await writeAudit(tx, {
    actorUserId,
    source: AUDIT_SOURCE.USER,
    entityType: AUDIT_ENTITY_TYPE.HOMEWORK_CHECK,
    entityId: existing.id,
    action: AUDIT_ACTION.CHECK_VERSE_OVERRIDDEN,
    oldValue: { lessonVerseId: input.lessonVerseId, score: previousScore },
    newValue: { lessonVerseId: input.lessonVerseId, score: input.score },
  });

  const yearSnapshotCache = await maybeRecomputeClosedYearSnapshots(
    tx,
    actor,
    lesson,
    input.pupilId,
    actorUserId,
  );

  await maybeEvaluatePupilAchievements(
    tx,
    actorUserId,
    input.pupilId,
    lesson.academicYearId,
    lesson.gradeId,
  );

  return {
    ok: true,
    data: {
      checkId: updated.id,
      updatedAt: updated.updatedAt.toISOString(),
      yearSnapshotCache,
    },
  };
}
