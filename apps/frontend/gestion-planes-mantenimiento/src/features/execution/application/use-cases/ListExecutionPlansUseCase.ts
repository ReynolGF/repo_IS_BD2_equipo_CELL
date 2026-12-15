import type { ExecutionPlan } from "../../domain/entities/executionPlan";
import type {
  ExecutionRepository,
  ExecutionScope,
} from "../../domain/repositories/ExecutionRepository";

export class ListExecutionPlansUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  execute(scope: ExecutionScope): Promise<ExecutionPlan[]> {
    return this.executionRepository.list(scope);
  }
}
