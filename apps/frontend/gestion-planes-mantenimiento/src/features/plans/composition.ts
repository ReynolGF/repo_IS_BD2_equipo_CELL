/**
 * Composition root de planes: instancia `PlanService` con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createPlanUseCases } from "./application/planUseCases";
import { PlanService } from "./infrastructure/services/PlanService";

/**
 * Casos de uso de planes respaldados por `PlanService`.
 */
export const planUseCases = createPlanUseCases(new PlanService(httpClient));
