import type { ExecutionIntervention } from "../../domain/entities/executionPlan";
import type {
  ExecutionRepository,
  ExecutionScope,
} from "../../domain/repositories/ExecutionRepository";

export class ListPlanInterventionsUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  execute(
    scope: ExecutionScope,
    planId: string,
  ): Promise<ExecutionIntervention[]> {
    return this.executionRepository.listPlanInterventions(scope, planId);
  }
}
