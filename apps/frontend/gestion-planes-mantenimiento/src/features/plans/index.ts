import { AssignPlanUseCase } from "./application/use-cases/AssignPlanUseCase";
import { DeletePlanUseCase } from "./application/use-cases/DeletePlanUseCase";
import { GeneratePlanUseCase } from "./application/use-cases/GeneratePlanUseCase";
import { GetPlanUseCase } from "./application/use-cases/GetPlanUseCase";
import { GetPlansUseCase } from "./application/use-cases/GetPlansUseCase";
import { ReviewPlanUseCase } from "./application/use-cases/ReviewPlanUseCase";
import { UpdatePlanUseCase } from "./application/use-cases/UpdatePlanUseCase";
import { ValidatePlanUseCase } from "./application/use-cases/ValidatePlanUseCase";
import { PlanService } from "./infrastructure/services/PlanService";

const planRepository = new PlanService();

export const getPlans = new GetPlansUseCase(planRepository);
export const getPlan = new GetPlanUseCase(planRepository);
export const generatePlan = new GeneratePlanUseCase(planRepository);
export const createPlan = generatePlan;
export const validatePlan = new ValidatePlanUseCase(planRepository);
export const reviewPlan = new ReviewPlanUseCase(planRepository);
export const assignPlan = new AssignPlanUseCase(planRepository);
export const updatePlan = new UpdatePlanUseCase(planRepository);
export const deletePlan = new DeletePlanUseCase(planRepository);
