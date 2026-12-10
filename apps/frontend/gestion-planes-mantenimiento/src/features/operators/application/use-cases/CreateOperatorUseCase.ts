import type { Operator } from "../../domain/models/Operator";
import type { OperatorRepository } from "../../domain/repositories/OperatorRepository";
import type { CreateOperatorDto } from "../dto/CreateOperatorDto";

export class CreateOperatorUseCase {
  private readonly operatorService: OperatorRepository;
  constructor(operatorService: OperatorRepository) {
    this.operatorService = operatorService;
  }

  execute(operator: CreateOperatorDto): Promise<Operator> {
    return this.operatorService.createOperator(operator);
  }
}
