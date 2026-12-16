import type { Operator } from "../../domain/models/Operator";

export type ShiftAPI = "morning" | "afternoon" | "night";

export interface OperatorLineAPI {
  id_line: number;
  name: string;
}

export interface OperatorSource {
  id_operator: number;
  id_user: number;
  name: string;
  email: string;
  isActive: boolean;
  age: number | null;
  shift: ShiftAPI;
}

const SHIFT_LABELS: Record<ShiftAPI, string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
};

export class OperatorMapper {
  static toDomain(
    source: OperatorSource,
    lines: OperatorLineAPI[],
    activePlans: number,
    compliance: number,
    reinspections: number,
  ): Operator {
    return {
      id: String(source.id_operator),
      name: source.name,
      email: source.email,
      isActive: source.isActive,
      age: source.age,
      shiftId: source.shift,
      shiftName: SHIFT_LABELS[source.shift],
      lineIds: lines.map((line) => String(line.id_line)),
      lineNames: lines.map((line) => line.name),
      compliance,
      assignedPlans: activePlans,
      reinspections,
    };
  }
}
