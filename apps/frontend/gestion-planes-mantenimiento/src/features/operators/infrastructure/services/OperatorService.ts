import { HttpClient } from "#/shared/http/httpClient";
import type { Operator } from "../../domain/models/Operator";
import type { CreateOperatorCommand } from "../../domain/repositories/CreateOperatorCommand";
import type { OperatorRepository } from "../../domain/repositories/OperatorRepository";
import type { UpdateOperatorCommand } from "../../domain/repositories/UpdateOperatorCommand";
import type { OperatorAPI } from "../mappers/OperatorAPI";

const httpClient = new HttpClient();

export class OperatorService implements OperatorRepository {
  createOperator(operator: CreateOperatorCommand): Promise<Operator> {
    throw new Error("Method not implemented.");
  }
  updateOperator(operator: UpdateOperatorCommand): Promise<Operator> {
    throw new Error("Method not implemented.");
  }
  deleteOperator(operatorId: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  getOperatorById(operatorId: string): Promise<Operator> {
    throw new Error("Method not implemented.");
  }
  getAllOperators(): Promise<Operator[]> {
    throw new Error("Method not implemented.");
  }
}
