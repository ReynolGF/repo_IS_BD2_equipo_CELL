import type { Criticality } from "#/shared/types/domain";
import type { Plan } from "../entities/plan";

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

export interface ValidatePlanCommand {
  planId: string;
  observations?: string;
}

export interface ReviewPlanCommand {
  planId: string;
  decision: "aprobar" | "rechazar";
  observations?: string;
  /** Obligatorio cuando la decisión es ``rechazar``. */
  newGenerationCriteria?: string;
}

export interface AssignPlanCommand {
  planId: string;
  operatorId: string;
  /** Fecha en formato ISO ``YYYY-MM-DD``. */
  assignmentDate: string;
}

export interface PlanRepository {
  getAllPlans(): Promise<Plan[]>;
  getPlanById(planId: string): Promise<Plan>;
  generatePlan(plan: GeneratePlanCommand): Promise<Plan>;
  validatePlan(plan: ValidatePlanCommand): Promise<Plan>;
  reviewPlan(plan: ReviewPlanCommand): Promise<Plan>;
  assignPlan(plan: AssignPlanCommand): Promise<Plan>;
}
