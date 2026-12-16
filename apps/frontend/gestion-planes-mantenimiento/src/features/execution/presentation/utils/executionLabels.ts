import type { BadgeTone } from "#/shared/types/ui";
import type {
  ExecutionReinspection,
  ExecutionStatus,
} from "../../domain/entities/executionPlan";

export const EXECUTION_STATUS_META: Record<
  ExecutionStatus,
  { label: string; tone: BadgeTone }
> = {
  asignado: { label: "Asignado", tone: "info" },
  "en-ejecucion": { label: "En ejecución", tone: "primary" },
  completado: { label: "Completado", tone: "success" },
};

export const REINSPECTION_STATUS_META: Record<
  ExecutionReinspection["status"],
  { label: string; tone: BadgeTone }
> = {
  pendiente: { label: "Pendiente", tone: "warning" },
  atendida: { label: "Atendida", tone: "info" },
  cerrada: { label: "Cerrada", tone: "success" },
};

export function reinspectionTone(
  status: ExecutionReinspection["status"],
): BadgeTone {
  return REINSPECTION_STATUS_META[status].tone;
}
