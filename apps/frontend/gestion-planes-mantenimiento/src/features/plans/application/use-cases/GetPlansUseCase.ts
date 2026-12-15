import type { Plan } from "../../domain/entities/plan";
import type { PlanRepository } from "../../domain/repositories/PlanRepository";

export class GetPlansUseCase {
  private readonly planRepository: PlanRepository;

  constructor(planRepository: PlanRepository) {
    this.planRepository = planRepository;
  }

  execute(): Promise<Plan[]> {
    return this.planRepository.getAllPlans();
  }
}
