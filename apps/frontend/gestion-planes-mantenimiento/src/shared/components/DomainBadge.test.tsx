import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  CriticalityBadge,
  EquipmentStatusBadge,
  InterventionResultBadge,
  PlanStatusBadge,
  SystemStatusBadge,
  TaskTypeBadge,
} from "./DomainBadge";
import type {
  Criticality,
  EquipmentStatus,
  InterventionResult,
  PlanStatus,
  TaskType,
} from "#/shared/types/domain";
import {
  CRITICALITY_LABELS,
  EQUIPMENT_STATUS_LABELS,
  INTERVENTION_RESULT_LABELS,
  PLAN_STATUS_LABELS,
  TASK_TYPE_LABELS,
} from "#/shared/types/domain";

describe("DomainBadge", () => {
  it.each(["preventive", "corrective", "predictive"] satisfies TaskType[])(
    "TaskTypeBadge muestra la etiqueta de %s",
    (type) => {
      render(<TaskTypeBadge type={type} />);
      expect(screen.getByText(TASK_TYPE_LABELS[type])).toBeInTheDocument();
    },
  );

  it.each(["low", "medium", "high"] satisfies Criticality[])(
    "CriticalityBadge muestra la etiqueta de %s",
    (criticality) => {
      render(<CriticalityBadge criticality={criticality} />);
      expect(screen.getByText(CRITICALITY_LABELS[criticality])).toBeInTheDocument();
    },
  );

  it.each(["operative", "in-risk", "stoped"] satisfies EquipmentStatus[])(
    "EquipmentStatusBadge y SystemStatusBadge muestran el estado %s",
    (status) => {
      const { unmount } = render(<EquipmentStatusBadge status={status} />);
      expect(screen.getByText(EQUIPMENT_STATUS_LABELS[status])).toBeInTheDocument();
      unmount();
      render(<SystemStatusBadge status={status} />);
      expect(screen.getByText(EQUIPMENT_STATUS_LABELS[status])).toBeInTheDocument();
    },
  );

  it.each(["conforme", "con-observaciones", "no-ejecutada"] satisfies InterventionResult[])(
    "InterventionResultBadge muestra el resultado %s",
    (result) => {
      render(<InterventionResultBadge result={result} />);
      expect(screen.getByText(INTERVENTION_RESULT_LABELS[result])).toBeInTheDocument();
    },
  );

  it.each([
    "borrador",
    "pendiente-revision",
    "rechazado",
    "aprobado",
    "asignado",
    "en-ejecucion",
    "completado",
  ] satisfies PlanStatus[])("PlanStatusBadge muestra el estado %s", (status) => {
    const { container } = render(<PlanStatusBadge status={status} />);
    expect(screen.getByText(PLAN_STATUS_LABELS[status])).toBeInTheDocument();
    if (status === "en-ejecucion") {
      expect(container.querySelector("[aria-hidden='true']")).not.toBeNull();
    }
  });
});
