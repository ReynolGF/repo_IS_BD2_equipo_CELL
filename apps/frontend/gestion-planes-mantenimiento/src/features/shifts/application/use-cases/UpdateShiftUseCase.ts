import type { Shift } from "../../domain/models/Shift";
import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";
import type { UpdateShiftDto } from "../dto/UpdateShiftDto";

export class UpdateShiftUseCase {
  private readonly shiftService: ShiftRepository;
  constructor(shiftService: ShiftRepository) {
    this.shiftService = shiftService;
  }

  execute(shift: UpdateShiftDto): Promise<Shift> {
    return this.shiftService.updateShift(shift);
  }
}
