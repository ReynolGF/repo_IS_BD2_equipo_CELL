import type { Shift } from "../models/Shift";
import type { CreateShiftCommand } from "./CreateShiftCommand";
import type { UpdateShiftCommand } from "./UpdateShiftCommand";

export interface ShiftRepository {
  createShift(shift: CreateShiftCommand): Promise<Shift>;
  updateShift(shift: UpdateShiftCommand): Promise<Shift>;
  deleteShift(shiftId: string): Promise<void>;
  getShiftById(shiftId: string): Promise<Shift>;
  getAllShifts(): Promise<Shift[]>;
}
