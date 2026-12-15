import type { GeneratePlanCommand } from "../../domain/repositories/GeneratePlanCommand";

/** La creación de un plan en este backend es una generación automática. */
export type CreatePlanDto = GeneratePlanCommand;
export type GeneratePlanDto = GeneratePlanCommand;
