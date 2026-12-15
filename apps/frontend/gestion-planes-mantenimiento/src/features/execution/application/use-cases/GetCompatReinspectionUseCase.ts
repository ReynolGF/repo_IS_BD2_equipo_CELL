import type { ExecutionReinspection } from "../../domain/entities/executionPlan";
import type {
  ExecutionRepository,
  ExecutionScope,
} from "../../domain/repositories/ExecutionRepository";

export class GetCompatReinspectionUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  execute(
    scope: ExecutionScope,
    reinspectionId: string,
  ): Promise<ExecutionReinspection> {
    return this.executionRepository.getCompatReinspection(
      scope,
      reinspectionId,
    );
  }
}
