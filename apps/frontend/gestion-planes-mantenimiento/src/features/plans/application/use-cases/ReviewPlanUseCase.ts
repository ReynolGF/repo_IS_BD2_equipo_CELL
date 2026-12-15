import type { Plan } from "../../domain/entities/plan";
import type { ReviewPlanDto } from "../dto/ReviewPlanDto";
import type { PlanRepository } from "../../domain/repositories/PlanRepository";

export class ReviewPlanUseCase {
  private readonly planRepository: PlanRepository;

  constructor(planRepository: PlanRepository) {
    this.planRepository = planRepository;
  }

  execute(plan: ReviewPlanDto): Promise<Plan> {
    return this.planRepository.reviewPlan(plan);
  }
}
