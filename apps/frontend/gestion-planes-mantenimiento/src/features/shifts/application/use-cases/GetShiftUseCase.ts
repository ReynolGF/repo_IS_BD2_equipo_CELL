import type { Shift } from "../../domain/models/Shift";
import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";

export class GetShiftUseCase {
  private readonly shiftService: ShiftRepository;
  constructor(shiftService: ShiftRepository) {
    this.shiftService = shiftService;
  }

  execute(shiftId: string): Promise<Shift> {
    return this.shiftService.getShiftById(shiftId);
  }
}
