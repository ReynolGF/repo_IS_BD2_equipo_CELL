import { validateSchema } from "#/shared/validations/validateSchema";
import type { Operator } from "../domain/models/Operator";
import type { OperatorRepository } from "../domain/repositories/OperatorRepository";
import {
  createOperatorSchema,
  updateOperatorSchema,
  type CreateOperatorDto,
  type UpdateOperatorDto,
} from "./schemas/operator.schemas";

export function createOperatorUseCases(repository: OperatorRepository) {
  return {
    getOperators: (): Promise<Operator[]> => repository.getAllOperators(),
    getOperator: (operatorId: string): Promise<Operator> =>
      repository.getOperatorById(operatorId),
    createOperator: (operator: CreateOperatorDto): Promise<Operator> =>
      repository.createOperator(
        validateSchema(createOperatorSchema, operator),
      ),
    updateOperator: (operator: UpdateOperatorDto): Promise<Operator> =>
      repository.updateOperator(
        validateSchema(updateOperatorSchema, operator),
      ),
    deleteOperator: (operatorId: string): Promise<void> =>
      repository.deleteOperator(operatorId),
  };
}
