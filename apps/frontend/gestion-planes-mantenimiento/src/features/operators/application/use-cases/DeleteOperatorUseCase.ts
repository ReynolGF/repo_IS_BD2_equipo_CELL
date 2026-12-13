import type { OperatorRepository } from "../../domain/repositories/OperatorRepository";

export class DeleteOperatorUseCase {
  private readonly operatorService: OperatorRepository;
  constructor(operatorService: OperatorRepository) {
    this.operatorService = operatorService;
  }

  execute(operatorId: string): Promise<void> {
    return this.operatorService.deleteOperator(operatorId);
  }
}
