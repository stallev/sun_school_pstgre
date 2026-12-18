import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LESSON_KIND, LESSON_STATUS, buildScoringSnapshot } from "@sunschool/domain";
import { LessonCheckTable } from "@/components/teacher/LessonCheckTable";
import type { LessonTablePageData } from "@/data/checks/load-lesson-table-page.server";
import type { TeacherCheckMessages } from "@/lib/messages/teacher-check-messages";
import { pickTeacherAchievementsMessages } from "@/lib/messages/pick-teacher-achievements-messages.server";
import teacherRu from "@/lib/messages/ru/teacher.json";

const tableHarness = vi.hoisted(() => ({ canFinish: false }));

vi.mock("@/components/teacher/use-lesson-check-table", () => ({
  useLessonCheckTable: () => ({
    stats: { present: 1, unchecked: 0, checked: 1, total: 1 },
    rows: [],
    filterPresent: false,
    filterUnchecked: false,
    pending: false,
    resetFilters: () => {},
    setFilterPresent: () => {},
    setFilterUnchecked: () => {},
    readOnly: true,
    busyCells: new Set<string>(),
    conflictIds: new Set<string>(),
    lessonCorrection: false,
    canFinish: tableHarness.canFinish,
    finishing: false,
    cellsBusy: false,
    finishCheck: () => {},
  }),
}));

vi.mock("@/lib/ui/use-md-up", () => ({
  useMdUp: () => false,
}));

vi.mock("@/lib/ui/use-lg-up", () => ({
  useLgUp: () => false,
}));

const messages = {
  tablePageTitle: "Таблица всех оценок",
  tableGroupMemory: "Стихи",
  tableGroupWork: "Тест и тетрадь",
  tableGroupTotal: "Баллы",
  linkLesson: "К уроку",
  tableLinkSequential: "Последовательная проверка",
  completeCheck: "Завершить проверку",
  tableFinishing: "Завершаем…",
  tableAchievementsNote: "начислятся после завершения проверки",
  tableAchievementsTerm: "Достижения",
  tableAchievementsHint: "Подробнее про начисление.",
  termHintAriaLabel: "Что значит «{term}»?",
  sheetOpen: "Печатная ведомость",
  sheetOpenAria: "Ведомость",
  emptyRosterTitle: "empty",
  emptyRosterDescription: "empty",
  emptyRosterAction: "empty",
  tableCountPresent: "были {count}",
  tableCountUnchecked: "не проверены {count}",
  tableProgressHeader: "Проверено {checked} из {total}",
  progressFraction: "{checked} из {total}",
  tableFilterAll: "Все",
  tableFilterPresent: "Были",
  tableFilterUnchecked: "Непроверенные",
  tableFootnote: "note",
} as TeacherCheckMessages;

const achievementMessages = pickTeacherAchievementsMessages(teacherRu);

const pageData: Extract<LessonTablePageData, { kind: "page" }> = {
  kind: "page",
  lessonId: "lesson-1",
  lessonOrdinal: 5,
  lessonTitle: "Урок 5",
  lessonDateIso: "2026-10-04",
  lessonStatus: LESSON_STATUS.HELD,
  lessonKind: LESSON_KIND.REGULAR,
  hasTest: true,
  canMutate: true,
  yearClosed: false,
  isAdmin: false,
  checkedCount: 1,
  versesToRecite: [],
  scoring: buildScoringSnapshot({
    useVerses: true,
    useTest: true,
    useNotebook: true,
    useSinging: true,
    maxVersesPerLesson: 3,
    weights: {},
  }),
  pupils: [
    {
      pupilId: "p1",
      displayName: "Иванов",
      present: true,
      homeworkChecked: true,
      testScore: 8,
      notebookScore: 9,
      singing: true,
      late: false,
      pointsTotal: 20,
      updatedAt: null,
      verseScores: {},
    },
  ],
  lessonMarks: { marksEnabled: false },
};

describe("LessonCheckTable (P26-T6)", () => {
  it("uses unified table title and column group labels", () => {
    const html = renderToStaticMarkup(
      <LessonCheckTable
        data={pageData}
        lessonDescription="Урок 5 · 4 октября"
        lessonDateLabel="4 октября"
        messages={messages}
        achievementMessages={achievementMessages}
        dictionaries={{ teacher: {}, common: {} }}
      />,
    );

    expect(html).toContain("Таблица всех оценок");
    expect(html).toContain("Урок 5 · 4 октября");
    expect(html).not.toContain("Урок 5 · Урок 5");
    expect(html).not.toContain("Завершить проверку");
  });

  it("shows finish check while the lesson is still open", () => {
    tableHarness.canFinish = true;
    const html = renderToStaticMarkup(
      <LessonCheckTable
        data={pageData}
        lessonDescription="Урок 5 · 4 октября"
        lessonDateLabel="4 октября"
        messages={messages}
        achievementMessages={achievementMessages}
        dictionaries={{ teacher: {}, common: {} }}
      />,
    );
    expect(html).toContain("Завершить проверку");
    expect(html).toContain("начислятся после завершения проверки");
    expect(html).toContain("Что значит «Достижения»?");
    tableHarness.canFinish = false;
  });
});
