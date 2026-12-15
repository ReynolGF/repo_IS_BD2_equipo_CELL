import type {
  OperatorLine,
  OperatorLinePlans,
} from "../../domain/entities/executionPlan";
import type { ExecutionRepository } from "../../domain/repositories/ExecutionRepository";

export class GetOperatorOverviewUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  plans(): Promise<OperatorLinePlans[]> {
    return this.executionRepository.getOperatorPlans();
  }

  lines(): Promise<OperatorLine[]> {
    return this.executionRepository.getOperatorLines();
  }
}
