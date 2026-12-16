/**
 * Puerto de dominio para las operaciones de planes.
 */

import type { Criticality } from "#/shared/types/domain";
import type { Plan } from "../entities/plan";

/**
 * Comando de generación de plan (línea, criticidad, porcentajes, cobertura, total y opcionales de revisión/tareas/estrategia).
 */
export interface GeneratePlanCommand {
  lineId: string;
  criticality: Criticality;
  preventivePercentage: number;
  correctivePercentage: number;
  predictivePercentage: number;
  /** Número de sistemas/equipos que debe cubrir el plan. */
  systemCoverage: number;
  totalTaskCount: number;
  originRevisionId?: string;
  taskIds?: string[];
  strategy?: "proximity" | "most_critical";
}

/**
 * Comando de validación (`planId`, `observations`).
 */
export interface ValidatePlanCommand {
  planId: string;
  observations?: string;
}

/**
 * Comando de revisión (`planId`, `decision`, `observations`, `newGenerationCriteria`).
 */
export interface ReviewPlanCommand {
  planId: string;
  decision: "aprobar" | "rechazar";
  observations?: string;
  /** Obligatorio cuando la decisión es ``rechazar``. */
  newGenerationCriteria?: string;
}

/**
 * Comando de asignación (`planId`, `operatorId`, `assignmentDate`).
 */
export interface AssignPlanCommand {
  planId: string;
  operatorId: string;
  /** Fecha en formato ISO ``YYYY-MM-DD``. */
  assignmentDate: string;
}

/**
 * Contrato del repositorio de planes.
 */
export interface PlanRepository {
  getAllPlans(): Promise<Plan[]>;
  getPlanById(planId: string): Promise<Plan>;
  generatePlan(plan: GeneratePlanCommand): Promise<Plan>;
  validatePlan(plan: ValidatePlanCommand): Promise<Plan>;
  reviewPlan(plan: ReviewPlanCommand): Promise<Plan>;
  assignPlan(plan: AssignPlanCommand): Promise<Plan>;
}
