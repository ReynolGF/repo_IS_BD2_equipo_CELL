import { OperatorService } from "#/features/operators/infrastructure/services/OperatorService";
import type { Shift } from "../../domain/models/Shift";
import type { CreateShiftCommand } from "../../domain/repositories/CreateShiftCommand";
import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";
import type { UpdateShiftCommand } from "../../domain/repositories/UpdateShiftCommand";
import { ShiftMapper } from "../mappers/ShiftAPI";

const operatorService = new OperatorService();

const NO_CRUD =
  "El backend no expone entidad ni endpoints de turnos: el turno es un enum del operario.";

export class ShiftService implements ShiftRepository {
  async createShift(_shift: CreateShiftCommand): Promise<Shift> {
    throw new Error(NO_CRUD);
  }

  async updateShift(_shift: UpdateShiftCommand): Promise<Shift> {
    throw new Error(NO_CRUD);
  }

  async deleteShift(_shiftId: string): Promise<void> {
    throw new Error(NO_CRUD);
  }

  async getShiftById(shiftId: string): Promise<Shift> {
    const shifts = await this.getAllShifts();
    const found = shifts.find((shift) => shift.id === shiftId);
    if (!found) throw new Error("Turno no encontrado");
    return found;
  }

  async getAllShifts(): Promise<Shift[]> {
    const operators = await operatorService.getAllOperators();
    return ShiftMapper.fromOperators(operators);
  }
}
