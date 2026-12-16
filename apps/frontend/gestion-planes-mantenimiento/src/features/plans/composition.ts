import { httpClient } from "#/app/httpClient";
import { createPlanUseCases } from "./application/planUseCases";
import { PlanService } from "./infrastructure/services/PlanService";

export const planUseCases = createPlanUseCases(new PlanService(httpClient));
