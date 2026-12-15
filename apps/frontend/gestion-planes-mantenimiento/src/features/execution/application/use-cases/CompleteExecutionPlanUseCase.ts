import { AppError } from "#/shared/errors/AppError";
import type { SessionUser } from "#/features/auth";
import type { ExecutionPlan } from "../../domain/entities/executionPlan";
import type { ExecutionRepository } from "../../domain/repositories/ExecutionRepository";

export class CompleteExecutionPlanUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  execute(user: SessionUser, planId: string): Promise<ExecutionPlan> {
    if (user.role === "technician") {
      throw new AppError(
        "PLAN_COMPLETE_FORBIDDEN",
        "El cierre del plan corresponde al operario asignado, al jefe de planta o al administrador.",
      );
    }
    return this.executionRepository.completePlan(planId);
  }
}
