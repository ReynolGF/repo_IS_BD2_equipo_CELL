import type { Plan } from "../../domain/entities/plan";
import type { ValidatePlanDto } from "../dto/ValidatePlanDto";
import type { PlanRepository } from "../../domain/repositories/PlanRepository";

export class ValidatePlanUseCase {
  private readonly planRepository: PlanRepository;

  constructor(planRepository: PlanRepository) {
    this.planRepository = planRepository;
  }

  execute(plan: ValidatePlanDto): Promise<Plan> {
    return this.planRepository.validatePlan(plan);
  }
}
