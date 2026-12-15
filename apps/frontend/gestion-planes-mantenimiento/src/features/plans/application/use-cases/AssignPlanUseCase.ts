import type { Plan } from "../../domain/entities/plan";
import type { AssignPlanDto } from "../dto/AssignPlanDto";
import type { PlanRepository } from "../../domain/repositories/PlanRepository";

export class AssignPlanUseCase {
  private readonly planRepository: PlanRepository;

  constructor(planRepository: PlanRepository) {
    this.planRepository = planRepository;
  }

  execute(plan: AssignPlanDto): Promise<Plan> {
    return this.planRepository.assignPlan(plan);
  }
}
