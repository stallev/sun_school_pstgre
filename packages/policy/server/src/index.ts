export {
  canAwardEventInGrade,
  canAwardManually,
  canCopyGroupAchievementPoints,
  canResolveAchievementSuggestion,
  canRevokeAward,
  canSetGroupAchievementMode,
  canSetGroupAchievementPoints,
  teacherRevokeUntil,
  type CanRevokeAwardFacts,
  type RevokeDecision,
  type RevokeDenyReason,
  type CanAwardEventInGradeFacts,
  type CanAwardManuallyFacts,
  type CanResolveAchievementSuggestionFacts,
  type CanCopyGroupAchievementPointsFacts,
  type CanSetGroupAchievementModeFacts,
  type CanSetGroupAchievementPointsFacts,
} from "./achievements-mutate";
export {
  canCreateFamily,
  canMutateFamily,
  type CanMutateFamilyFacts,
} from "./family-mutate";
export {
  canEditPupilBirthDate,
  type CanEditPupilBirthDateFacts,
} from "./pupil-birth-date";
export {
  canListFamilyContacts,
  type CanListFamilyContactsFacts,
} from "./family-contacts";
export {
  canMutateOwnChildConsent,
  type CanMutateOwnChildConsentFacts,
} from "./parent-consent";
export {
  canViewGroupYear,
  canViewPupilYears,
} from "./analytics-year";
export type { CanViewGroupYearFacts, CanViewPupilYearsFacts } from "./analytics-year";
export { ALLOWED, isActive } from "./context";
export type { PolicyDecision, PolicySessionContext } from "./context";
export { checkRole } from "./require-role";
