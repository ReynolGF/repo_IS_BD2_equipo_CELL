import type { Shift } from "../models/Shift";

export interface ShiftRepository {
  getAllShifts(): Promise<Shift[]>;
}
