import type { Operator } from "../../domain/models/Operator";

type ShiftAPI = "morning" | "afternoon" | "night";

/** Operario tal como lo devuelve ``GET /users?occupation=operator``. */
export interface OperatorUserAPI {
  id_user: number;
  name: string;
  email: string;
  occupation: "operator";
  is_active: boolean;
  id_operator: number;
  age: number;
  shift: ShiftAPI;
}

/** Operario tal como lo devuelve ``GET /lines/{id}/operators``. */
export interface AssignedOperatorAPI {
  id_operator: number;
  id_user: number;
  name: string;
  shift: ShiftAPI;
  is_active: boolean;
}

export interface OperatorLineAPI {
  id_line: number;
  name: string;
}

export interface OperatorAssignmentAPI {
  id_operator: number;
  id_plan: number;
}

export interface OperatorPlanAPI {
  id_plan: number;
  status:
    | "generated"
    | "validated"
    | "approved"
    | "rejected"
    | "in_execution"
    | "completed";
}

export interface OperatorReinspectionAPI {
  id_operator: number;
}

export interface OperatorSource {
  id_operator: number;
  id_user: number;
  name: string;
  age: number | null;
  shift: ShiftAPI;
}

export const SHIFT_LABELS: Record<ShiftAPI, string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
};

export class OperatorMapper {
  static toDomain(
    source: OperatorSource,
    lines: OperatorLineAPI[],
    activePlans: number | null,
    compliance: number | null,
    complianceNote: string | null,
    reinspections: number | null,
  ): Operator {
    return {
      id: String(source.id_operator),
      name: source.name,
      age: source.age,
      shiftId: source.shift,
      shiftName: SHIFT_LABELS[source.shift],
      lineIds: lines.map((line) => String(line.id_line)),
      lineNames: lines.map((line) => line.name),
      compliance,
      complianceNote,
      assignedPlans: activePlans,
      reinspections,
    };
  }
}
