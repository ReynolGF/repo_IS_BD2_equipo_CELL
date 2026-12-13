import type { Operator } from "../../domain/models/Operator";
import type { OperatorRepository } from "../../domain/repositories/OperatorRepository";
import type { UpdateOperatorDto } from "../dto/UpdateOperatorDto";

export class UpdateOperatorUseCase {
  private readonly operatorService: OperatorRepository;
  constructor(operatorService: OperatorRepository) {
    this.operatorService = operatorService;
  }

  execute(operator: UpdateOperatorDto): Promise<Operator> {
    return this.operatorService.updateOperator(operator);
  }
}
