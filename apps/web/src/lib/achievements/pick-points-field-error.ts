import type { MutationResult } from "@sunschool/domain";
import type { Dictionary } from "@/lib/messages/dictionary-types";
import { resolveMessageKey } from "@/lib/messages/resolve-message-key";

/** Server field error for the points input (e.g. `ACHIEVEMENT_POINTS_EXCEED`), resolved to text; `null` when absent. */
export const pickPointsFieldError = (
  state: MutationResult | null,
  dictionaries: Record<string, Dictionary>,
): string | null => {
  if (!state || state.ok) return null;
  const key = state.fields?.points;
  return key ? resolveMessageKey(dictionaries, key) : null;
};
