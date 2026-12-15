import type { Plan } from "../../domain/entities/plan";
import type { PlanRepository } from "../../domain/repositories/PlanRepository";

export class GetPlanUseCase {
  private readonly planRepository: PlanRepository;

  constructor(planRepository: PlanRepository) {
    this.planRepository = planRepository;
  }

  execute(planId: string): Promise<Plan> {
    return this.planRepository.getPlanById(planId);
  }
}
