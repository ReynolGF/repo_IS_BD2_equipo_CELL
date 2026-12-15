import type { SupportTechnician } from "../../domain/entities/executionPlan";
import type {
  ExecutionRepository,
  ExecutionScope,
} from "../../domain/repositories/ExecutionRepository";

export class GetSupportTechniciansUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  execute(
    scope: ExecutionScope,
    planId: string,
  ): Promise<SupportTechnician[]> {
    return this.executionRepository.getSupportTechnicians(scope, planId);
  }
}
