import type { Plan } from "../../domain/entities/plan";
import type { CreatePlanDto } from "../dto/CreatePlanDto";
import type { PlanRepository } from "../../domain/repositories/PlanRepository";

export class GeneratePlanUseCase {
  private readonly planRepository: PlanRepository;

  constructor(planRepository: PlanRepository) {
    this.planRepository = planRepository;
  }

  execute(plan: CreatePlanDto): Promise<Plan> {
    return this.planRepository.generatePlan(plan);
  }
}
