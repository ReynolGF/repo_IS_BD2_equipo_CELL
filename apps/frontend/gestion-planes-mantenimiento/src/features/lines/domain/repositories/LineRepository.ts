/**
 * Puerto de dominio para el CRUD de líneas.
 */

import type { Line } from "../models/Line";

/**
 * Comando de creación de línea (`name`, `process`).
 */
export interface CreateLineCommand {
  name: string;
  process: string;
}

/**
 * Comando de actualización de línea (`id` y campos opcionales).
 */
export interface UpdateLineCommand {
  id: string;
  name?: string;
  process?: string;
}

/**
 * Contrato del repositorio de líneas (`createLine`, `updateLine`, `deleteLine`, `getLineById`, `getAllLines`).
 */
export interface LineRepository {
  createLine(line: CreateLineCommand): Promise<Line>;
  updateLine(line: UpdateLineCommand): Promise<Line>;
  deleteLine(lineId: string): Promise<void>;
  getLineById(lineId: string): Promise<Line>;
  getAllLines(): Promise<Line[]>;
}
