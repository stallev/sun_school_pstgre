import { CHECK_LESSON_LESSON_DATE_CODES } from "@/lib/achievements/catalog-display";

/** True for events awarded «for this lesson» (no date field). */
export const isCheckLessonLessonDateCode = (code: string): boolean =>
  (CHECK_LESSON_LESSON_DATE_CODES as readonly string[]).includes(code);
