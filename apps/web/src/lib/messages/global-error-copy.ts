/** Minimal copy for root `global-error.tsx` (outside providers). */
export const GLOBAL_ERROR_COPY = {
  ru: {
    title: "Что-то пошло не так",
    description: "Сервер не смог завершить запрос. Повторите попытку через минуту.",
    retry: "Повторить",
    home: "На главную",
    digestLabel: "Код для поддержки",
  },
  en: {
    title: "Something went wrong",
    description: "The server could not finish the request. Try again in a moment.",
    retry: "Try again",
    home: "Go to home",
    digestLabel: "Support code",
  },
} as const;

export type GlobalErrorCopy = {
  title: string;
  description: string;
  retry: string;
  home: string;
  digestLabel: string;
};

export const pickGlobalErrorCopy = (): GlobalErrorCopy => {
  if (typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("en")) {
    return GLOBAL_ERROR_COPY.en;
  }
  return GLOBAL_ERROR_COPY.ru;
};
