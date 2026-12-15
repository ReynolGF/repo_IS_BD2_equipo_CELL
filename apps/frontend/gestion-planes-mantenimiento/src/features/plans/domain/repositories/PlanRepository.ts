import type { Plan } from "../entities/plan";
import type { AssignPlanCommand } from "./AssignPlanCommand";
import type { GeneratePlanCommand } from "./GeneratePlanCommand";
import type { ReviewPlanCommand } from "./ReviewPlanCommand";
import type { UpdatePlanCommand } from "./UpdatePlanCommand";
import type { ValidatePlanCommand } from "./ValidatePlanCommand";

export interface PlanRepository {
  getAllPlans(): Promise<Plan[]>;
  getPlanById(planId: string): Promise<Plan>;
  generatePlan(plan: GeneratePlanCommand): Promise<Plan>;
  validatePlan(plan: ValidatePlanCommand): Promise<Plan>;
  reviewPlan(plan: ReviewPlanCommand): Promise<Plan>;
  assignPlan(plan: AssignPlanCommand): Promise<Plan>;
  /** No soportado por la API actual; el servicio lanza un error explícito. */
  updatePlan(plan: UpdatePlanCommand): Promise<Plan>;
  /** No soportado por la API actual; el servicio lanza un error explícito. */
  deletePlan(planId: string): Promise<void>;
}
