import type { Operator } from "#/features/operators/domain/models/Operator";
import type { Shift } from "../../domain/models/Shift";

const SHIFT_ORDER = ["morning", "afternoon", "night"] as const;

const SHIFT_NAMES: Record<(typeof SHIFT_ORDER)[number], string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
};

export const SHIFT_IDS = SHIFT_ORDER;

/**
 * Agrupa operarios reales por el enum de turno del backend.
 *
 * No existe una entidad Turno en la API; este mapper solo deriva la vista a partir de
 * ``operator.shift`` y de las métricas ya calculadas para cada operario.
 */
export class ShiftMapper {
  static fromOperators(operators: Operator[]): Shift[] {
    return SHIFT_ORDER.flatMap((shiftId) => {
      const members = operators.filter(
        (operator) => operator.shiftId === shiftId,
      );
      if (members.length === 0) return [];

      const activePlans = members.every(
        (operator) => operator.assignedPlans !== null,
      )
        ? members.reduce(
            (sum, operator) => sum + (operator.assignedPlans ?? 0),
            0,
          )
        : null;
      const complianceValues = members
        .map((operator) => operator.compliance)
        .filter((value): value is number => value !== null);
      const reinspections = members.every(
        (operator) => operator.reinspections !== null,
      )
        ? members.reduce(
            (sum, operator) => sum + (operator.reinspections ?? 0),
            0,
          )
        : null;

      return [
        {
          id: shiftId,
          name: SHIFT_NAMES[shiftId],
          operators: members.map((operator) => ({
            id: operator.id,
            name: operator.name,
            compliance: operator.compliance,
          })),
          lineNames: [
            ...new Set(members.flatMap((operator) => operator.lineNames)),
          ],
          activePlans,
          averageCompliance:
            complianceValues.length === 0
              ? null
              : Math.round(
                  complianceValues.reduce((sum, value) => sum + value, 0) /
                    complianceValues.length,
                ),
          reinspections,
        },
      ];
    });
  }
}
