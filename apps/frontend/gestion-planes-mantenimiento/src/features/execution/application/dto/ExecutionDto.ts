import type { InterventionResult } from "#/shared/types/domain";

export type ExecutionInterventionResultAPI =
  | "fulfilled"
  | "partial"
  | "unfulfilled";

export type ExecutionManualResultAPI =
  | "confirmed"
  | "corrected"
  | "discarded";

export interface RecordInterventionDto {
  planId: string;
  taskId: string;
  result: InterventionResult;
  notes: string;
}

export interface RequestInterventionReinspectionDto {
  interventionId: string;
  reason: string;
  supportTechnicianId?: string;
}

export interface ResolveReinspectionDto {
  reinspectionId: string;
  manualResult: ExecutionManualResultAPI;
}

export function resultToBackend(
  result: InterventionResult,
): ExecutionInterventionResultAPI {
  switch (result) {
    case "conforme":
      return "fulfilled";
    case "con-observaciones":
      return "partial";
    case "no-ejecutada":
      return "unfulfilled";
  }
}

export function resultFromBackend(
  result: ExecutionInterventionResultAPI,
): InterventionResult {
  switch (result) {
    case "fulfilled":
      return "conforme";
    case "partial":
      return "con-observaciones";
    case "unfulfilled":
      return "no-ejecutada";
  }
}

export const MANUAL_RESULT_LABELS: Record<ExecutionManualResultAPI, string> = {
  confirmed: "Confirmado (conforme)",
  corrected: "Corregido",
  discarded: "Descartado",
};
