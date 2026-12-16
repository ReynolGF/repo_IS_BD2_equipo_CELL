/**
 * Puerto de dominio para consultar turnos.
 */

import type { Shift } from "../models/Shift";

/**
 * Contrato del repositorio de turnos (`getAllShifts`).
 */
export interface ShiftRepository {
  getAllShifts(): Promise<Shift[]>;
}
