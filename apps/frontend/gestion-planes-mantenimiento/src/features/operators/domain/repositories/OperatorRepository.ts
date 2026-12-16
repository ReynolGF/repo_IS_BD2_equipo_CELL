/**
 * Puerto de dominio para el CRUD de operarios.
 */

import type { Operator } from "../models/Operator";

/**
 * Comando de creación de operario.
 */
export interface CreateOperatorCommand {
  name: string;
  email: string;
  password: string;
  age: number;
  shift: "morning" | "afternoon" | "night";
  lineIds?: string[];
}

/**
 * Comando de actualización de operario.
 */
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

/**
 * Contrato del repositorio de operarios.
 */
export interface OperatorRepository {
  createOperator(operator: CreateOperatorCommand): Promise<Operator>;
  updateOperator(operator: UpdateOperatorCommand): Promise<Operator>;
  deleteOperator(operatorId: string): Promise<void>;
  getOperatorById(operatorId: string): Promise<Operator>;
  getAllOperators(): Promise<Operator[]>;
}
