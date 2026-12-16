import type { Operator } from "../models/Operator";

export interface CreateOperatorCommand {
  name: string;
  email: string;
  password: string;
  age: number;
  shift: "morning" | "afternoon" | "night";
  lineIds?: string[];
}

export interface UpdateOperatorCommand {
  id: string;
  name?: string;
  email?: string;
  password?: string;
  age?: number;
  shift?: "morning" | "afternoon" | "night";
  isActive?: boolean;
  lineIds?: string[];
}

export interface OperatorRepository {
  createOperator(operator: CreateOperatorCommand): Promise<Operator>;
  updateOperator(operator: UpdateOperatorCommand): Promise<Operator>;
  deleteOperator(operatorId: string): Promise<void>;
  getOperatorById(operatorId: string): Promise<Operator>;
  getAllOperators(): Promise<Operator[]>;
}
