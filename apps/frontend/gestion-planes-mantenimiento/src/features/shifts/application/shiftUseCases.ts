/**
 * Caso de uso de turnos: obtiene los turnos agregados por operario.
 */

import type { Shift } from "../domain/models/Shift";
import type { ShiftRepository } from "../domain/repositories/ShiftRepository";

/**
 * Crea los casos de uso de turnos.
 *
 * @param repository - `ShiftRepository`.
 * @returns `{ getShifts() }`.
 */
export function createShiftUseCases(repository: ShiftRepository) {
  return {
    getShifts: (): Promise<Shift[]> => repository.getAllShifts(),
  };
}
