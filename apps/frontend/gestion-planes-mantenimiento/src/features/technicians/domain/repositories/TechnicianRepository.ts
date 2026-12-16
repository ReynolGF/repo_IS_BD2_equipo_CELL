/**
 * Puerto de dominio para el CRUD de técnicos.
 */

import type { Technician } from "../models/Technician";

/**
 * Autorización de entrada por línea (coincide con `PUT /lines/{id}/authorizations/{id}`).
 */
export interface TechnicianAuthorizationInput {
  lineId: string;
  canGenerate: boolean;
  canValidate: boolean;
}

/**
 * Comando de creación de técnico.
 *
 * `authorizations` permite conceder permisos distintos por línea (forma alineada con el
 * backend). `lineIds` + `canGenerate` + `canValidate` se conservan como forma abreviada
 * equivalente para todas las líneas indicadas.
 */
export interface CreateTechnicianCommand {
  name: string;
  email: string;
  specialty: string;
  password: string;
  authorizations?: TechnicianAuthorizationInput[];
  lineIds?: string[];
  canGenerate?: boolean;
  canValidate?: boolean;
}

/**
 * Comando de actualización de técnico.
 *
 * Si se envía `authorizations`, se sincronizan las autorizaciones por línea con esos permisos;
 * si no, se usa la forma abreviada `lineIds` + `canGenerate` + `canValidate`.
 */
export interface UpdateTechnicianCommand {
  id: string;
  name?: string;
  email?: string;
  specialty?: string;
  password?: string;
  isActive?: boolean;
  authorizations?: TechnicianAuthorizationInput[];
  lineIds?: string[];
  canGenerate?: boolean;
  canValidate?: boolean;
}

/**
 * Contrato del repositorio de técnicos.
 */
export interface TechnicianRepository {
  createTechnician(technician: CreateTechnicianCommand): Promise<Technician>;
  updateTechnician(technician: UpdateTechnicianCommand): Promise<Technician>;
  deleteTechnician(technicianId: string): Promise<void>;
  getTechnicianById(technicianId: string): Promise<Technician>;
  getAllTechnicians(): Promise<Technician[]>;
}
