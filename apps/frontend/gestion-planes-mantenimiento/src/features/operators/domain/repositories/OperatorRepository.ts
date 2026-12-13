import type { Operator } from "../models/Operator";
import type { CreateOperatorCommand } from "./CreateOperatorCommand";
import type { UpdateOperatorCommand } from "./UpdateOperatorCommand";

export interface OperatorRepository {
  createOperator(operator: CreateOperatorCommand): Promise<Operator>;
  updateOperator(operator: UpdateOperatorCommand): Promise<Operator>;
  deleteOperator(operatorId: string): Promise<void>;
  getOperatorById(operatorId: string): Promise<Operator>;
  getAllOperators(): Promise<Operator[]>;
}
