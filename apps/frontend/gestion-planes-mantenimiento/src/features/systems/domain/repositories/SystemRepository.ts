/**
 * Puerto de dominio para el CRUD de sistemas/equipos.
 */

import type { System } from "../models/System";

/**
 * Comando de creación de equipo (`name`, `description?`, `lineId?`).
 */
export interface CreateSystemCommand {
  name: string;
  description?: string;
  lineId?: string;
}

/**
 * Comando de actualización de equipo (`id`, campos opcionales y `lineId`).
 */
export interface UpdateSystemCommand {
  id: string;
  name?: string;
  description?: string;
  lineId?: string;
}

/**
 * Opciones de listado: `includeCriticality` (calcula la criticidad desde lecturas de sensores).
 */
export interface SystemQueryOptions {
  /** Calcula la criticidad a partir de las lecturas de sensores (solo roles con acceso). */
  includeCriticality?: boolean;
}

/**
 * Contrato del repositorio de equipos (`createSystem`, `updateSystem`, `deleteSystem`, `getSystemById`, `getAllSystems`).
 */
export interface SystemRepository {
  createSystem(system: CreateSystemCommand): Promise<System>;
  updateSystem(system: UpdateSystemCommand): Promise<System>;
  deleteSystem(systemId: string): Promise<void>;
  getSystemById(systemId: string): Promise<System>;
  getAllSystems(options?: SystemQueryOptions): Promise<System[]>;
}
