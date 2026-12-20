import "server-only";

import { APP_LOCALE, type AppLocale } from "@sunschool/domain";
import type { Dictionary } from "@/lib/messages/get-dictionary";
import { getMessage } from "@/lib/messages/get-dictionary";
import type { MessageLocale } from "@/lib/messages/dictionary-types";
import { formatPlural } from "@/lib/messages/plural";
import { assertSerializableMessages } from "@/lib/messages/assert-serializable-messages";
import type { TeacherLessonScreensMessages } from "@/lib/messages/teacher-lesson-screens-messages";
import { formatLessonDisplaySubtitle, isDefaultLessonTitle } from "@/lib/lesson/format-lesson-display-title";
import { PUPIL_GRAMMATICAL_GENDER } from "@/lib/person/resolve-pupil-grammatical-gender";

const lessonSubtitleTemplates = (teacher: Dictionary) => ({
  withDate: getMessage(teacher, "lesson.detail.subtitle_with_date"),
  withTitle: getMessage(teacher, "lesson.detail.subtitle_with_title"),
  ordinalOnly: getMessage(teacher, "lesson.detail.subtitle_ordinal"),
});

const fill = (template: string, values: Record<string, string | number>): string =>
  Object.entries(values).reduce(
    (text, [key, value]) => text.replace(`{${key}}`, String(value)),
    template,
  );

const appLocaleToMessageLocale = (locale: AppLocale): MessageLocale =>
  locale === APP_LOCALE.EN ? "en" : "ru";

export const pickLessonsGradeFilterMessages = (teacher: Dictionary) => {
  const slice = {
    gradeFilterLabel: getMessage(teacher, "lesson.list.grade_filter"),
    gradeFilterApply: getMessage(teacher, "lesson.list.grade_apply"),
  };
  assertSerializableMessages(slice, "lessonsGradeFilter");
  return slice;
};

export const pickLessonDeleteMessages = (messages: TeacherLessonScreensMessages) => {
  const slice = {
    actionDelete: messages.actionDelete,
    deleteConfirmTitle: messages.deleteConfirmTitle,
    deleteConfirmDescription: messages.deleteConfirmDescription,
    deleteConfirmAction: messages.deleteConfirmAction,
    deleteCancel: messages.deleteCancel,
    toastDeleted: messages.toastDeleted,
  };
  assertSerializableMessages(slice, "lessonDelete");
  return slice;
};

export const pickTeacherLessonScreensMessages = (
  teacher: Dictionary,
  locale: AppLocale,
): TeacherLessonScreensMessages => {
  const messageLocale = appLocaleToMessageLocale(locale);
  const ordinalShortTemplate = getMessage(teacher, "lesson.list.ordinal_short");
  const subtitleTemplates = lessonSubtitleTemplates(teacher);

  return {
  listTitle: getMessage(teacher, "lesson.list.title"),
  listSubtitle: (group, year) =>
    fill(getMessage(teacher, "lesson.list.subtitle"), { group, year }),
  versesPageTitle: getMessage(teacher, "lesson.verses_page.title"),
  versesPageSubtitle: (group, year) =>
    fill(getMessage(teacher, "lesson.verses_page.subtitle"), { group, year }),
  versesLibraryDescription: getMessage(teacher, "lesson.verses_page.library_description"),
  versesSearchLabel: getMessage(teacher, "lesson.verses_page.search_label"),
  versesSearchPlaceholder: getMessage(teacher, "lesson.verses_page.search_placeholder"),
  versesSearchEmpty: getMessage(teacher, "lesson.verses_page.search_empty"),
  versesAddButton: getMessage(teacher, "lesson.verses_page.add_verse"),
  versesAddDialogTitle: getMessage(teacher, "lesson.verses_page.add_dialog_title"),
  versesAddDialogDescription: getMessage(teacher, "lesson.verses_page.add_dialog_description"),
  newLesson: getMessage(teacher, "lesson.list.new_lesson"),
  gradeFilterLabel: getMessage(teacher, "lesson.list.grade_filter"),
  gradeFilterApply: getMessage(teacher, "lesson.list.grade_apply"),
  emptyLessonsTitle: getMessage(teacher, "lesson.list.empty_title"),
  emptyLessonsDescription: getMessage(teacher, "lesson.list.empty_description"),
  emptyLessonsAction: getMessage(teacher, "lesson.list.empty_action"),
  listOrdinalShort: (ordinal) =>
    fill(getMessage(teacher, "lesson.list.ordinal_short"), { n: ordinal }),
  listCheckFraction: (checked, total) =>
    fill(getMessage(teacher, "lesson.list.check_fraction"), { checked, total }),
  listProgressFraction: (checked, total) =>
    fill(getMessage(teacher, "lesson.list.progress_fraction"), { checked, total }),
  listReviewBadge: getMessage(teacher, "lesson.list.review_badge"),
  listReviewSubline: getMessage(teacher, "lesson.list.review_subline"),
  emptyVersesTitle: getMessage(teacher, "lesson.verses_page.empty_title"),
  emptyVersesDescription: getMessage(teacher, "lesson.verses_page.empty_description"),
  lessonCardTitle: (ordinal, title) =>
    formatLessonDisplaySubtitle(
      ordinal,
      title,
      null,
      locale,
      subtitleTemplates,
      ordinalShortTemplate,
    ),
  lessonDisplaySubtitle: (ordinal, title, dateLabel) =>
    formatLessonDisplaySubtitle(
      ordinal,
      title,
      dateLabel,
      locale,
      subtitleTemplates,
      ordinalShortTemplate,
    ),
  lessonLeadLine: (leadName) =>
    fill(getMessage(teacher, "lesson.detail.lead_line"), { lead: leadName }),
  listRowTitle: (ordinal, title) =>
    formatLessonDisplaySubtitle(
      ordinal,
      title,
      null,
      locale,
      subtitleTemplates,
      ordinalShortTemplate,
    ),
  lessonMetaLine: (ordinal, dateLabel, leadName) =>
    fill(getMessage(teacher, "lesson.detail.meta_line"), {
      n: ordinal,
      date: dateLabel,
      lead: leadName,
    }),
  checkSectionTitle: getMessage(teacher, "lesson.detail.check_section_title"),
  actionContinueCheck: getMessage(teacher, "lesson.detail.action_continue_check"),
  actionStartCheck: getMessage(teacher, "lesson.detail.action_start_check"),
  actionSummaryTable: getMessage(teacher, "lesson.detail.action_summary_table"),
  assignedVersesTitle: getMessage(teacher, "lesson.detail.assigned_verses_title"),
  assignedVersesHintNext: (nextOrdinal) =>
    fill(getMessage(teacher, "lesson.detail.assigned_verses_hint_next"), { n: nextOrdinal }),
  assignedVersesHintNextFallback: getMessage(
    teacher,
    "lesson.detail.assigned_verses_hint_next_fallback",
  ),
  reviewSectionTitle: getMessage(teacher, "lesson.detail.review_section_title"),
  reviewSectionDescription: getMessage(teacher, "lesson.detail.review_section_description"),
  dateLabel: getMessage(teacher, "lesson.detail.date"),
  leadLabel: getMessage(teacher, "lesson.detail.lead"),
  kindRegular: getMessage(teacher, "lesson.form.kind_regular"),
  kindReview: getMessage(teacher, "lesson.form.kind_review"),
  hasTestYes: getMessage(teacher, "lesson.detail.has_test_yes"),
  hasTestNo: getMessage(teacher, "lesson.detail.has_test_no"),
  bodyTitle: getMessage(teacher, "lesson.detail.body"),
  versesTitle: getMessage(teacher, "lesson.form.verses_title"),
  versesEmpty: getMessage(teacher, "lesson.form.verses_empty"),
  verseMissing: getMessage(teacher, "lesson.detail.verse_missing"),
  checkProgressLabel: getMessage(teacher, "lesson.detail.check_progress"),
  checkNotStarted: getMessage(teacher, "lesson.detail.check_not_started"),
  checkPartial: (checked, total) =>
    fill(getMessage(teacher, "lesson.detail.check_partial"), { checked, total }),
  checkCompleted: getMessage(teacher, "lesson.detail.check_completed"),
  actionCheck: getMessage(teacher, "lesson.detail.action_check"),
  actionEdit: getMessage(teacher, "lesson.detail.action_edit"),
  actionDelete: getMessage(teacher, "lesson.detail.action_delete"),
  deleteConfirmTitle: getMessage(teacher, "lesson.detail.delete_confirm_title"),
  deleteConfirmDescription: getMessage(teacher, "lesson.detail.delete_confirm_description"),
  deleteConfirmAction: getMessage(teacher, "lesson.detail.delete_confirm_action"),
  deleteCancel: getMessage(teacher, "lesson.form.cancel"),
  toastDeleted: getMessage(teacher, "lesson.toast_deleted"),
  checkStubTitle: getMessage(teacher, "lesson.check_stub.title"),
  checkStubDescription: getMessage(teacher, "lesson.check_stub.description"),
  checkStubBack: getMessage(teacher, "lesson.form.back_lesson"),
  usedInLessons: getMessage(teacher, "lesson.verses_page.used_in"),
  versesLessonsPrefix: getMessage(teacher, "lesson.verses_page.lessons_prefix"),
  versesSortLabel: getMessage(teacher, "lesson.verses_page.sort_label"),
  versesSortByBible: getMessage(teacher, "lesson.verses_page.sort_by_bible"),
  versesSortByLessons: getMessage(teacher, "lesson.verses_page.sort_by_lessons"),
  versesNotUsed: getMessage(teacher, "lesson.verses_page.not_used"),
  lessonUsageLink: (ordinal, title) => {
    const trimmed = title.trim();
    if (isDefaultLessonTitle(trimmed, ordinal, locale, ordinalShortTemplate)) {
      return fill(getMessage(teacher, "lesson.verses_page.usage_link_only"), { n: ordinal });
    }
    return fill(getMessage(teacher, "lesson.verses_page.usage_link"), { n: ordinal, title: trimmed });
  },
  unassignedTitle: getMessage(teacher, "group.unassigned_title"),
  unassignedDescription: getMessage(teacher, "group.unassigned_description"),
  yearClosedTitle: getMessage(teacher, "group.year_closed_title"),
  yearClosedDescription: getMessage(teacher, "group.year_closed_description"),
  todayPageSubtitle: (group, year) =>
    fill(getMessage(teacher, "lesson.today.page_subtitle"), { group, year }),
  todayGreeting: (name, part) => {
    const useName = name.trim().length > 0;
    const key =
      part === "morning"
        ? useName
          ? "lesson.today.greeting_morning"
          : "lesson.today.greeting_morning_only"
        : part === "afternoon"
          ? useName
            ? "lesson.today.greeting_afternoon"
            : "lesson.today.greeting_afternoon_only"
          : useName
            ? "lesson.today.greeting_evening"
            : "lesson.today.greeting_evening_only";
    return useName ? fill(getMessage(teacher, key), { name }) : getMessage(teacher, key);
  },
  todayLessonHeading: (ordinal, dateLabel) =>
    fill(getMessage(teacher, "lesson.today.card_heading"), { n: ordinal, date: dateLabel }),
  todayLessonSubline: (ordinal, title, verseRefsLabel) => {
    if (verseRefsLabel) {
      return verseRefsLabel;
    }
    if (isDefaultLessonTitle(title, ordinal, locale, ordinalShortTemplate)) {
      return "";
    }
    return title.trim();
  },
  todayIncompleteLabel: getMessage(teacher, "lesson.today.incomplete_label"),
  todayContinueCheck: getMessage(teacher, "lesson.today.continue_check"),
  todayCheckedStudentsLabel: getMessage(teacher, "lesson.today.checked_students_label"),
  todayCheckedOfWord: getMessage(teacher, "lesson.today.checked_of_word"),
  todayProgressStub: getMessage(teacher, "lesson.today.progress_stub"),
  todayWeekTitle: getMessage(teacher, "lesson.today.week_title"),
  todayWeekNextLesson: getMessage(teacher, "lesson.today.week_next_lesson"),
  todayWeekNextLessonValue: (date, ordinal, title) =>
    fill(getMessage(teacher, "lesson.today.week_next_lesson_value"), {
      date,
      n: ordinal,
      title,
    }),
  todayWeekLate: getMessage(teacher, "lesson.today.week_late"),
  todayWeekLateValue: (pupilName, lessonDate, gender) => {
    const templateKey =
      gender === PUPIL_GRAMMATICAL_GENDER.MALE
        ? "lesson.today.week_late_value_male"
        : gender === PUPIL_GRAMMATICAL_GENDER.FEMALE
          ? "lesson.today.week_late_value_female"
          : "lesson.today.week_late_value_unknown";
    return fill(getMessage(teacher, templateKey), {
      pupil: pupilName,
      date: lessonDate,
    });
  },
  todayWeekLateAction: getMessage(teacher, "lesson.today.week_late_action"),
  todayWeekBricks: getMessage(teacher, "lesson.today.week_bricks"),
  todayWeekBricksValue: (count) =>
    formatPlural(
      {
        one: getMessage(teacher, "lesson.today.week_bricks_value_one"),
        few: getMessage(teacher, "lesson.today.week_bricks_value_few"),
        many: getMessage(teacher, "lesson.today.week_bricks_value_many"),
        other: getMessage(teacher, "lesson.today.week_bricks_value_many"),
      },
      count,
      messageLocale,
    ),
  todayWeekBricksNegativeHint: getMessage(teacher, "lesson.today.week_bricks_negative_hint"),
  todayWeekOpen: (label) => fill(getMessage(teacher, "lesson.today.week_open"), { label }),
  locale,
};
};
