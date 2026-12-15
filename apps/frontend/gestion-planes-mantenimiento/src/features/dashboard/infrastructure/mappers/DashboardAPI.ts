import type {
  PlanInterventionAPI,
  PlanSummaryAPI,
} from "#/features/plans/infrastructure/mappers/PlanAPI";

export type { PlanInterventionAPI, PlanSummaryAPI };

export interface PageAPI<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

/** Elemento de ``GET /operators/me/plans``. */
export interface OperatorLinePlansAPI {
  line: { id_line: number };
  plans: Array<{ plan: PlanSummaryAPI }>;
}
