import type { Operator } from "../../domain/models/Operator";
import type { OperatorRepository } from "../../domain/repositories/OperatorRepository";

export class GetOperatorUseCase {
  private readonly operatorService: OperatorRepository;
  constructor(operatorService: OperatorRepository) {
    this.operatorService = operatorService;
  }

  execute(operatorId: string): Promise<Operator> {
    return this.operatorService.getOperatorById(operatorId);
  }
}
