/**
 * achievement_group_points_contract §6.2 — effective points for a group-year override.
 */
export function resolveEffectivePoints(globalPoints: number, override: number | undefined): number {
  return override === undefined ? globalPoints : override;
}

/**
 * ADR-023 §4 п. 3–4 — teacher-chosen EVENT points: `usual` = min(effective, max), cap = `max ?? effective`.
 * A maximum below the effective value lowers both usual and cap to the maximum.
 */
export function resolveEventPointsRange(
  effectivePoints: number,
  maxManualPoints: number | null | undefined,
): { usual: number; max: number } {
  if (maxManualPoints == null) return { usual: effectivePoints, max: effectivePoints };
  return { usual: Math.min(effectivePoints, maxManualPoints), max: maxManualPoints };
}
