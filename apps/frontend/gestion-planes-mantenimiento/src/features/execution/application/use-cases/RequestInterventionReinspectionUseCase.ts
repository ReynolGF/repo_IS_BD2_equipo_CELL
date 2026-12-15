import { AppError } from "#/shared/errors/AppError";
import type { SessionUser } from "#/features/auth";
import type { ExecutionReinspection } from "../../domain/entities/executionPlan";
import type { ExecutionRepository } from "../../domain/repositories/ExecutionRepository";
import type { RequestInterventionReinspectionDto } from "../dto/ExecutionDto";

export class RequestInterventionReinspectionUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  execute(
    user: SessionUser,
    request: RequestInterventionReinspectionDto,
  ): Promise<ExecutionReinspection> {
    if (user.role !== "operator") {
      throw new AppError(
        "REINSPECTION_FORBIDDEN",
        "La solicitud de reinspección corresponde al operario de la intervención.",
      );
    }
    if (request.reason.trim().length < 8) {
      throw new AppError(
        "REINSPECTION_REASON",
        "Explica el motivo de la reinspección con al menos 8 caracteres.",
      );
    }
    return this.executionRepository.requestInterventionReinspection({
      interventionId: request.interventionId,
      reason: request.reason.trim(),
      ...(request.supportTechnicianId
        ? { supportTechnicianId: request.supportTechnicianId }
        : {}),
    });
  }
}
