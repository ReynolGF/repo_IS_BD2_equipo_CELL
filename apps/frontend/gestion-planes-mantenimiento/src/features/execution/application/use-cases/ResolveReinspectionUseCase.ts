import { AppError } from "#/shared/errors/AppError";
import type { SessionUser } from "#/features/auth";
import type { ExecutionReinspection } from "../../domain/entities/executionPlan";
import type { ExecutionRepository } from "../../domain/repositories/ExecutionRepository";
import type { ResolveReinspectionDto } from "../dto/ExecutionDto";

export class ResolveReinspectionUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  execute(
    user: SessionUser,
    request: ResolveReinspectionDto,
  ): Promise<ExecutionReinspection> {
    if (user.role !== "technician") {
      throw new AppError(
        "REINSPECTION_RESOLVE_FORBIDDEN",
        "El resultado de la reinspección lo registra un técnico de la línea.",
      );
    }
    return this.executionRepository.resolveCompatReinspection({
      reinspectionId: request.reinspectionId,
      manualResult: request.manualResult,
    });
  }
}
