/**
 * Badges especializados que traducen valores de dominio (tipo de tarea, criticidad, estado de equipo, resultado de intervención y estado del plan) a etiquetas y tonos visuales.
 */

import {
  Activity,
  AlertTriangle,
  CircleCheck,
  CircleDashed,
  ShieldAlert,
} from "lucide-react";
import { Badge } from "./Badge";
import {
  CRITICALITY_LABELS,
  EQUIPMENT_STATUS_LABELS,
  INTERVENTION_RESULT_LABELS,
  PLAN_STATUS_LABELS,
  TASK_TYPE_LABELS,
} from "#/shared/types/domain";
import type {
  Criticality,
  EquipmentStatus,
  InterventionResult,
  PlanStatus,
  TaskType,
} from "#/shared/types/domain";
import { PLAN_STATUS_TONES, type BadgeTone } from "#/shared/types/ui";

const typeTone: Record<TaskType, BadgeTone> = {
  preventive: "primary",
  corrective: "danger",
  predictive: "accent",
};

const criticalityTone: Record<Criticality, BadgeTone> = {
  high: "danger",
  medium: "warning",
  low: "success",
};

const equipmentTone: Record<EquipmentStatus, BadgeTone> = {
  operative: "success",
  "in-risk": "warning",
  stoped: "danger",
};

const resultTone: Record<InterventionResult, BadgeTone> = {
  conforme: "success",
  "con-observaciones": "warning",
  "no-ejecutada": "danger",
};

const resultIcon: Record<InterventionResult, typeof CircleCheck> = {
  conforme: CircleCheck,
  "con-observaciones": AlertTriangle,
  "no-ejecutada": CircleDashed,
};

/**
 * Badge del tipo de tarea (`preventive`, `corrective`, `predictive`).
 *
 * @param props - `type`.
 * @returns Etiqueta traducida con tono semántico.
 */
export function TaskTypeBadge({ type }: { type: TaskType }) {
  return (
    <Badge tone={typeTone[type]} dot>
      {TASK_TYPE_LABELS[type]}
    </Badge>
  );
}

/**
 * Badge de criticidad (`low`, `medium`, `high`) con icono y tono asociados.
 *
 * @param props - `criticality`.
 */
export function CriticalityBadge({
  criticality,
}: {
  criticality: Criticality;
}) {
  const Icon =
    criticality === "high"
      ? ShieldAlert
      : criticality === "medium"
        ? AlertTriangle
        : Activity;
  return (
    <Badge tone={criticalityTone[criticality]}>
      <Icon size={12} aria-hidden="true" />
      {CRITICALITY_LABELS[criticality]}
    </Badge>
  );
}

/**
 * Badge del estado operativo traducido al vocabulario de UI (`operative`, `in-risk`, `stoped`).
 *
 * @param props - `status`.
 */
export function EquipmentStatusBadge({ status }: { status: EquipmentStatus }) {
  return (
    <Badge tone={equipmentTone[status]} dot>
      {EQUIPMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

/**
 * Alias de `EquipmentStatusBadge` para los componentes de sistemas y sensores.
 */
export const SystemStatusBadge = EquipmentStatusBadge;

/**
 * Badge del resultado de una intervención (`conforme`, `con-observaciones`, `no-ejecutada`) con icono y tono.
 *
 * @param props - `result`.
 */
export function InterventionResultBadge({
  result,
}: {
  result: InterventionResult;
}) {
  const Icon = resultIcon[result];
  return (
    <Badge tone={resultTone[result]}>
      <Icon size={12} aria-hidden="true" />
      {INTERVENTION_RESULT_LABELS[result]}
    </Badge>
  );
}

/**
 * Badge del estado de un plan de mantenimiento según `PLAN_STATUS_TONES` y `PLAN_STATUS_LABELS`.
 *
 * @param props - `status`.
 */
export function PlanStatusBadge({ status }: { status: PlanStatus }) {
  return (
    <Badge tone={PLAN_STATUS_TONES[status]} dot={status === "en-ejecucion"}>
      {PLAN_STATUS_LABELS[status]}
    </Badge>
  );
}
