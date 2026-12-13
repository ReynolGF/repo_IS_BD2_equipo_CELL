import type { Shift } from "../../domain/models/Shift";
import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";

export class GetShiftsUseCase {
  private readonly shiftService: ShiftRepository;
  constructor(shiftService: ShiftRepository) {
    this.shiftService = shiftService;
  }

  execute(): Promise<Shift[]> {
    return this.shiftService.getAllShifts();
  }
}
