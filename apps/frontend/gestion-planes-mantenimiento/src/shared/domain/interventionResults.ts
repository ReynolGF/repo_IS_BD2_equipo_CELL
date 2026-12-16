import type { InterventionResult } from "#/shared/types/domain";

export type InterventionResultAPI = "fulfilled" | "partial" | "unfulfilled";

export const INTERVENTION_RESULT_FROM_API: Record<
  InterventionResultAPI,
  InterventionResult
> = {
  fulfilled: "conforme",
  partial: "con-observaciones",
  unfulfilled: "no-ejecutada",
};

export const INTERVENTION_RESULT_TO_API: Record<
  InterventionResult,
  InterventionResultAPI
> = {
  conforme: "fulfilled",
  "con-observaciones": "partial",
  "no-ejecutada": "unfulfilled",
};
