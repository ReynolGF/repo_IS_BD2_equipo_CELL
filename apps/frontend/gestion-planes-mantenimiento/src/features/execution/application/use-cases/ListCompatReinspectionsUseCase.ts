import type {
  CompatReinspectionFilters,
  ExecutionReinspection,
} from "../../domain/entities/executionPlan";
import type {
  ExecutionRepository,
  ExecutionScope,
} from "../../domain/repositories/ExecutionRepository";

export class ListCompatReinspectionsUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  execute(
    scope: ExecutionScope,
    filters: CompatReinspectionFilters,
  ): Promise<ExecutionReinspection[]> {
    return this.executionRepository.listCompatReinspections(scope, filters);
  }
}
