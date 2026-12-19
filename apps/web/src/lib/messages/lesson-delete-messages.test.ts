import { APP_LOCALE } from "@sunschool/domain";
import { describe, expect, it } from "vitest";
import teacherEn from "@/lib/messages/en/teacher.json";
import teacherRu from "@/lib/messages/ru/teacher.json";
import {
  pickLessonDeleteMessages,
  pickTeacherLessonScreensMessages,
} from "@/lib/messages/pick-teacher-lesson-screens-messages.server";

describe("lesson delete button client props", () => {
  it.each([
    [APP_LOCALE.RU, teacherRu],
    [APP_LOCALE.EN, teacherEn],
  ] as const)("passes only serializable labels in %s", (locale, dictionary) => {
    const messages = pickTeacherLessonScreensMessages(dictionary, locale);
    const labels = pickLessonDeleteMessages(messages);
    expect(structuredClone(labels)).toEqual({
      actionDelete: messages.actionDelete,
      deleteConfirmTitle: messages.deleteConfirmTitle,
      deleteConfirmDescription: messages.deleteConfirmDescription,
      deleteConfirmAction: messages.deleteConfirmAction,
      deleteCancel: messages.deleteCancel,
      toastDeleted: messages.toastDeleted,
    });
  });
});
