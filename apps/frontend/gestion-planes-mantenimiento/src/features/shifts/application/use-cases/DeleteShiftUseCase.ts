import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";

export class DeleteShiftUseCase {
  private readonly shiftService: ShiftRepository;
  constructor(shiftService: ShiftRepository) {
    this.shiftService = shiftService;
  }

  execute(shiftId: string): Promise<void> {
    return this.shiftService.deleteShift(shiftId);
  }
}
