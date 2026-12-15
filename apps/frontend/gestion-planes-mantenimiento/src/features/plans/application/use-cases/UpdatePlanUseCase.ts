import type { Plan } from "../../domain/entities/plan";
import type { UpdatePlanDto } from "../dto/UpdatePlanDto";
import type { PlanRepository } from "../../domain/repositories/PlanRepository";

export class UpdatePlanUseCase {
  private readonly planRepository: PlanRepository;

  constructor(planRepository: PlanRepository) {
    this.planRepository = planRepository;
  }

  execute(plan: UpdatePlanDto): Promise<Plan> {
    return this.planRepository.updatePlan(plan);
  }
}
