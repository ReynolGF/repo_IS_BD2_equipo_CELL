import { AppError } from "#/shared/errors/AppError";
import type { SessionUser } from "#/features/auth";
import type { ExecutionRepository } from "../../domain/repositories/ExecutionRepository";
import type { RecordInterventionDto } from "../dto/ExecutionDto";

export class RecordInterventionUseCase {
  private readonly executionRepository: ExecutionRepository;

  constructor(executionRepository: ExecutionRepository) {
    this.executionRepository = executionRepository;
  }

  async execute(
    user: SessionUser,
    request: RecordInterventionDto,
  ): Promise<void> {
    if (user.role !== "operator") {
      throw new AppError(
        "EXECUTION_RECORD_FORBIDDEN",
        "El registro de intervenciones corresponde al operario asignado.",
      );
    }
    if (request.notes.trim().length < 5) {
      throw new AppError(
        "EXECUTION_NOTES_REQUIRED",
        "Agrega una nota breve sobre el resultado de la intervención.",
      );
    }

    await this.executionRepository.recordIntervention({
      planId: request.planId,
      taskId: request.taskId,
      result: request.result,
      notes: request.notes.trim(),
    });
  }
}
