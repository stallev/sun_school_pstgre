import "server-only";
import {
  AUDIT_ACTION,
  AUDIT_ENTITY_TYPE,
  AUDIT_SOURCE,
  LESSON_KIND,
  MUTATION_ERROR_CODES,
  updateLessonInputSchema,
  type LessonKind,
  type MutationResult,
  type UpdateLessonInput,
} from "@sunschool/domain";
import { writeAudit, type Prisma, type PrismaClient } from "@sunschool/db";
import { isMutationErr } from "../access/access-admin-guards.server";
import { mutationFromZodError } from "../access/map-zod-fields";
import { loadGradeInOrganization } from "../school/school-group-shared.server";
import { replaceLessonGoldenVerses, validateLessonVerseRanges } from "./lesson-verses.server";
import {
  assertLeadTeacherOnGrade,
  assertLessonActorForExisting,
  isoToLessonDate,
  lessonDateToIso,
  lessonHasHomeworkChecks,
  loadActorOrganizationId,
  loadLessonInOrganization,
  lockLessonYearAndAssertActive,
  recalculateLessonOrdinals,
} from "./lesson-shared.server";

type Tx = Prisma.TransactionClient;

const versesUnchanged = (
  existing: { goldenVerse: { bookId: string; startChapter: number; startVerse: number; endChapter: number; endVerse: number } }[],
  input: UpdateLessonInput,
): boolean => {
  if (existing.length !== input.verses.length) return false;
  for (let index = 0; index < existing.length; index += 1) {
    const row = existing[index]?.goldenVerse;
    const next = input.verses[index];
    if (!row || !next) return false;
    if (
      row.bookId !== next.bookId ||
      row.startChapter !== next.startChapter ||
      row.startVerse !== next.startVerse ||
      row.endChapter !== next.endChapter ||
      row.endVerse !== next.endVerse
    ) {
      return false;
    }
  }
  return true;
};

export async function updateLessonInTransaction(
  tx: Tx,
  actorUserId: string,
  organizationId: string,
  input: UpdateLessonInput,
): Promise<MutationResult> {
  const lesson = await loadLessonInOrganization(tx, input.lessonId, organizationId);
  if (isMutationErr(lesson)) return lesson;

  const actor = await assertLessonActorForExisting(tx, actorUserId, organizationId, lesson);
  if (isMutationErr(actor)) return actor;

  const lessonDateIso = lessonDateToIso(lesson.lessonDate);
  const dateChanged = input.lessonDate !== lessonDateIso;
  const testChanged = input.hasTest !== lesson.hasTest;
  const canEditReviewTest = lesson.kind === LESSON_KIND.REVIEW && input.kind === LESSON_KIND.REVIEW;
  const lessonDate = isoToLessonDate(input.lessonDate);

  if (testChanged) {
    const year = await lockLessonYearAndAssertActive(tx, lesson.academicYearId, organizationId, input.lessonDate);
    if (isMutationErr(year)) return year;
  }
  const hasChecks = await lessonHasHomeworkChecks(tx, lesson.id);

  if (hasChecks) {
    if (
      input.kind !== lesson.kind ||
      (testChanged && !canEditReviewTest)
    ) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.VALIDATION,
        message: "teacher.lesson.verse_locked",
        fields: { verses: "teacher.lesson.verse_locked" },
      };
    }
    const linked = await tx.lessonGoldenVerse.findMany({
      where: { lessonId: lesson.id },
      orderBy: { position: "asc" },
      select: {
        goldenVerse: {
          select: {
            bookId: true,
            startChapter: true,
            startVerse: true,
            endChapter: true,
            endVerse: true,
          },
        },
      },
    });
    // Imported review lessons may retain historical links hidden by the review form.
    const keepReviewLinks = lesson.kind === LESSON_KIND.REVIEW && input.verses.length === 0;
    if (!keepReviewLinks && !versesUnchanged(linked, input)) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.CHECK_VERSE_LOCKED,
        message: "teacher.lesson.verse_locked",
        fields: { verses: "teacher.lesson.verse_locked" },
      };
    }
  }
  if (!testChanged && (!hasChecks || dateChanged)) {
    const year = await lockLessonYearAndAssertActive(
      tx,
      lesson.academicYearId,
      organizationId,
      input.lessonDate,
    );
    if (isMutationErr(year)) return year;
  }

  if (canEditReviewTest && testChanged && !input.hasTest) {
    const scored = await tx.homeworkCheck.findFirst({
      where: { lessonId: lesson.id, testScore: { not: null } },
      select: { id: true },
    });
    if (scored) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.VALIDATION,
        message: "teacher.lesson.test_scores_locked",
        fields: { hasTest: "teacher.lesson.test_scores_locked" },
      };
    }
  }

  if (hasChecks && dateChanged) {
    const outsideEnrollment = await tx.homeworkCheck.findFirst({
      where: {
        lessonId: lesson.id,
        pupil: {
          enrollments: {
            none: {
              gradeId: lesson.gradeId,
              academicYearId: lesson.academicYearId,
              startsOn: { lte: lessonDate },
              OR: [{ endsOn: null }, { endsOn: { gte: lessonDate } }],
            },
          },
        },
      },
      select: { id: true },
    });
    if (outsideEnrollment) {
      return {
        ok: false,
        code: MUTATION_ERROR_CODES.VALIDATION,
        message: "teacher.lesson.date_outside_enrollment",
        fields: { lessonDate: "teacher.lesson.date_outside_enrollment" },
      };
    }
  }

  const grade = await loadGradeInOrganization(tx, lesson.gradeId, organizationId);
  if (isMutationErr(grade)) return grade;

  if (!hasChecks) {
    const settings = await tx.gradeSettings.findUnique({
      where: {
        gradeId_academicYearId: { gradeId: lesson.gradeId, academicYearId: lesson.academicYearId },
      },
      select: { maxVersesPerLesson: true },
    });
    const maxVerses = settings?.maxVersesPerLesson ?? 3;
    const versesError = await validateLessonVerseRanges(tx, grade.language, input.verses, maxVerses);
    if (versesError) return versesError;
  }

  const leadError = await assertLeadTeacherOnGrade(
    tx,
    input.leadTeacherId,
    lesson.gradeId,
    lesson.academicYearId,
    organizationId,
  );
  if (leadError) return leadError;

  await tx.lesson.update({
    where: { id: lesson.id },
    data: {
      title: input.title,
      lessonDate,
      kind: hasChecks ? (lesson.kind as LessonKind) : input.kind,
      body: input.body ?? null,
      ...(testChanged ? { hasTest: input.hasTest } : {}),
      leadTeacherId: input.leadTeacherId,
    },
  });

  if (!hasChecks) {
    await replaceLessonGoldenVerses(tx, organizationId, lesson.id, input.verses);
  }
  if (!hasChecks || dateChanged) {
    await recalculateLessonOrdinals(tx, lesson.gradeId, lesson.academicYearId);
  }

  await tx.gradeEvent.updateMany({
    where: { lessonId: lesson.id },
    data: { title: input.title, eventDate: lessonDate },
  });

  await writeAudit(tx, {
    actorUserId,
    source: AUDIT_SOURCE.USER,
    entityType: AUDIT_ENTITY_TYPE.LESSON,
    entityId: lesson.id,
    action: AUDIT_ACTION.LESSON_UPDATED,
    oldValue: { title: lesson.title, leadTeacherId: lesson.leadTeacherId, lessonDate: lessonDateIso, hasTest: lesson.hasTest },
    newValue: { title: input.title, leadTeacherId: input.leadTeacherId, lessonDate: input.lessonDate, hasTest: input.hasTest },
  });

  return { ok: true };
}

export async function updateLesson(
  db: PrismaClient,
  actorUserId: string,
  raw: unknown,
): Promise<MutationResult> {
  const parsed = updateLessonInputSchema.safeParse(raw);
  if (!parsed.success) return mutationFromZodError(parsed.error);

  return db.$transaction(async (tx) => {
    const organizationId = await loadActorOrganizationId(tx, actorUserId);
    if (!organizationId) {
      return { ok: false, code: MUTATION_ERROR_CODES.NOT_FOUND, message: "common.errors.not_found" };
    }
    return updateLessonInTransaction(tx, actorUserId, organizationId, parsed.data);
  });
}
