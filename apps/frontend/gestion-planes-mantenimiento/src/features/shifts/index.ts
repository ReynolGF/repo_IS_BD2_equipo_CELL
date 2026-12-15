import { GetShiftsUseCase } from "./application/use-cases/GetShiftsUseCase";
import { ShiftService } from "./infrastructure/services/ShiftService";

const shiftRepository = new ShiftService();

export const getShifts = new GetShiftsUseCase(shiftRepository);
