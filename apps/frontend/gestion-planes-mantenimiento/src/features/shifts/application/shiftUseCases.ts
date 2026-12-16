import type { Shift } from "../domain/models/Shift";
import type { ShiftRepository } from "../domain/repositories/ShiftRepository";

export function createShiftUseCases(repository: ShiftRepository) {
  return {
    getShifts: (): Promise<Shift[]> => repository.getAllShifts(),
  };
}
