/**
 * Mapas de conversión entre los valores de resultado de intervención del backend (`fulfilled`, `partial`, `unfulfilled`) y los valores de dominio de la UI (`conforme`, `con-observaciones`, `no-ejecutada`).
 */

import type { InterventionResult } from "#/shared/types/domain";

/**
 * Valores de resultado de intervención que acepta/emite la API.
 */
export type InterventionResultAPI = "fulfilled" | "partial" | "unfulfilled";

/**
 * Traduce el resultado de la API al vocabulario de dominio de la UI (`fulfilled` → `conforme`, etc.).
 */
export const INTERVENTION_RESULT_FROM_API: Record<
  InterventionResultAPI,
  InterventionResult
> = {
  fulfilled: "conforme",
  partial: "con-observaciones",
  unfulfilled: "no-ejecutada",
};

/**
 * Traduce el resultado de dominio de la UI al valor que espera la API (`conforme` → `fulfilled`, etc.).
 */
export const INTERVENTION_RESULT_TO_API: Record<
  InterventionResult,
  InterventionResultAPI
> = {
  conforme: "fulfilled",
  "con-observaciones": "partial",
  "no-ejecutada": "unfulfilled",
};
