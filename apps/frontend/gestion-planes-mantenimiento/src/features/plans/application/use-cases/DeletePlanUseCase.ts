import type { PlanRepository } from "../../domain/repositories/PlanRepository";

export class DeletePlanUseCase {
  private readonly planRepository: PlanRepository;

  constructor(planRepository: PlanRepository) {
    this.planRepository = planRepository;
  }

  execute(planId: string): Promise<void> {
    return this.planRepository.deletePlan(planId);
  }
}
