import { CreateShiftUseCase } from "./application/use-cases/CreateShiftUseCase";
import { DeleteShiftUseCase } from "./application/use-cases/DeleteShiftUseCase";
import { GetShiftsUseCase } from "./application/use-cases/GetShiftsUseCase";
import { GetShiftUseCase } from "./application/use-cases/GetShiftUseCase";
import { UpdateShiftUseCase } from "./application/use-cases/UpdateShiftUseCase";
import { ShiftService } from "./infrastructure/services/ShiftService";

const shiftRepository = new ShiftService();

export const getShifts = new GetShiftsUseCase(shiftRepository);
export const getShift = new GetShiftUseCase(shiftRepository);
export const createShift = new CreateShiftUseCase(shiftRepository);
export const updateShift = new UpdateShiftUseCase(shiftRepository);
export const deleteShift = new DeleteShiftUseCase(shiftRepository);
