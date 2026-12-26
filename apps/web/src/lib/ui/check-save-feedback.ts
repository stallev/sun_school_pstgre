export const CHECK_SAVE_FEEDBACK_EVENT = "check-save-feedback";

/** Notify the indicator only after the server confirms the save. */
export function notifyCheckSaved(label: string): void {
  window.dispatchEvent(new CustomEvent(CHECK_SAVE_FEEDBACK_EVENT, { detail: label }));
}
