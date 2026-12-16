/**
 * Puerto de dominio con todas las operaciones de ejecución e inspecciones.
 */

import type { Role } from "#/shared/domain/auth/Role";
import type { InterventionResult } from "#/shared/types/domain";
import type {
  CompatManualResult,
  CompatReinspectionFilters,
  ExecutionIntervention,
  ExecutionPlan,
  ExecutionReinspection,
  OperatorLine,
  OperatorLinePlans,
  SupportTechnician,
} from "../entities/executionPlan";

/**
 * Alcance de ejecución derivado de la sesión: rol, operario, líneas y nombre visible.
 */
export interface ExecutionScope {
  role: Role;
  operatorId?: string;
  lineIds?: string[];
  userName?: string;
}

/**
 * Comando para registrar una intervención.
 */
export interface RecordInterventionCommand {
  planId: string;
  taskId: string;
  result: InterventionResult;
  notes: string;
}

/**
 * Comando para solicitar una reinspección.
 */
export interface RequestInterventionReinspectionCommand {
  interventionId: string;
  reason: string;
  supportTechnicianId?: string;
}

/**
 * Comando para resolver una reinspección.
 */
export interface ResolveReinspectionCommand {
  reinspectionId: string;
  manualResult: CompatManualResult;
}

/**
 * Contrato del repositorio de ejecución (listado, cierre, intervenciones, reinspecciones, planes/líneas del operario y técnicos de apoyo).
 */
export interface ExecutionRepository {
  list(scope: ExecutionScope): Promise<ExecutionPlan[]>;
  completePlan(planId: string): Promise<ExecutionPlan>;
  recordIntervention(command: RecordInterventionCommand): Promise<void>;
  listPlanInterventions(
    scope: ExecutionScope,
    planId: string,
  ): Promise<ExecutionIntervention[]>;
  requestInterventionReinspection(
    command: RequestInterventionReinspectionCommand,
  ): Promise<ExecutionReinspection>;
  listCompatReinspections(
    scope: ExecutionScope,
    filters: CompatReinspectionFilters,
  ): Promise<ExecutionReinspection[]>;
  getCompatReinspection(
    scope: ExecutionScope,
    reinspectionId: string,
  ): Promise<ExecutionReinspection>;
  resolveCompatReinspection(
    command: ResolveReinspectionCommand,
  ): Promise<ExecutionReinspection>;
  getOperatorPlans(): Promise<OperatorLinePlans[]>;
  getOperatorLines(): Promise<OperatorLine[]>;
  getSupportTechnicians(
    scope: ExecutionScope,
    planId: string,
  ): Promise<SupportTechnician[]>;
}
