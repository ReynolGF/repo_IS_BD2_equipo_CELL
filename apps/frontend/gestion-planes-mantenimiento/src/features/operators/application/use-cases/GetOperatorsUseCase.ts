import type { Operator } from "../../domain/models/Operator";
import type { OperatorRepository } from "../../domain/repositories/OperatorRepository";

export class GetOperatorsUseCase {
  private readonly operatorService: OperatorRepository;
  constructor(operatorService: OperatorRepository) {
    this.operatorService = operatorService;
  }

  execute(): Promise<Operator[]> {
    return this.operatorService.getAllOperators();
  }
}
