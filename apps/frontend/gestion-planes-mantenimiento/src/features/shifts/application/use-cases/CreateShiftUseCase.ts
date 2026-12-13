import type { Shift } from "../../domain/models/Shift";
import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";
import type { CreateShiftDto } from "../dto/CreateShiftDto";

export class CreateShiftUseCase {
  private readonly shiftService: ShiftRepository;
  constructor(shiftService: ShiftRepository) {
    this.shiftService = shiftService;
  }

  execute(shift: CreateShiftDto): Promise<Shift> {
    return this.shiftService.createShift(shift);
  }
}
