import { HttpClient } from "#/shared/http/httpClient";
import type { Shift } from "../../domain/models/Shift";
import type { CreateShiftCommand } from "../../domain/repositories/CreateShiftCommand";
import type { ShiftRepository } from "../../domain/repositories/ShiftRepository";
import type { UpdateShiftCommand } from "../../domain/repositories/UpdateShiftCommand";
import type { ShiftAPI } from "../mappers/ShiftAPI";

const httpClient = new HttpClient();

export class ShiftService implements ShiftRepository {
  createShift(shift: CreateShiftCommand): Promise<Shift> {
    throw new Error("Method not implemented.");
  }
  updateShift(shift: UpdateShiftCommand): Promise<Shift> {
    throw new Error("Method not implemented.");
  }
  deleteShift(shiftId: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  getShiftById(shiftId: string): Promise<Shift> {
    throw new Error("Method not implemented.");
  }
  getAllShifts(): Promise<Shift[]> {
    throw new Error("Method not implemented.");
  }
}
