/**
 * Puerto de dominio del panel: alcance de consulta y método de resumen.
 */

import type { Role } from "#/shared/domain/auth/Role";
import type { DashboardSummary } from "../models/DashboardSummary";

/**
 * Alcance del panel: rol, líneas visibles y `operatorId` opcional.
 */
export interface DashboardScope {
  role: Role;
  lineIds: string[];
  operatorId?: string;
}

/**
 * Contrato del repositorio del panel (`getSummary(scope)`).
 */
export interface DashboardRepository {
  getSummary(scope: DashboardScope): Promise<DashboardSummary>;
}
