/**
 * Casos de uso de ejecución: listado de planes, resumen del operario, cierre de plan, registro de intervenciones, reinspecciones y técnicos de apoyo. Aplica comprobaciones de rol previas y valida con Zod.
 */

import {
  canCompleteExecutionPlan,
  canResolveReinspection,
  isOperator,
} from "#/shared/domain/auth/accessSpecs";
import type { SessionUser } from "#/shared/domain/auth/SessionUser";
import { AppError } from "#/shared/errors/AppError";
import { validateSchema } from "#/shared/validations/validateSchema";
import type {
  CompatReinspectionFilters,
  ExecutionIntervention,
  ExecutionPlan,
  ExecutionReinspection,
  OperatorLine,
  OperatorLinePlans,
  SupportTechnician,
} from "../domain/entities/executionPlan";
import type {
  ExecutionRepository,
  ExecutionScope,
} from "../domain/repositories/ExecutionRepository";
import {
  recordInterventionSchema,
  requestInterventionReinspectionSchema,
  resolveReinspectionSchema,
  type RecordInterventionDto,
  type RequestInterventionReinspectionDto,
  type ResolveReinspectionDto,
} from "./schemas/execution.schemas";

/**
 * Crea los casos de uso de ejecución.
 *
 * @param repository - `ExecutionRepository`.
 * @returns Objeto con:
 * - `listExecutionPlans(scope)` y `listPlanInterventions(scope, planId)`: delegación directa.
 * - `getOperatorOverview()`: combina `getOperatorPlans()` y `getOperatorLines()`.
 * - `completeExecutionPlan(user, planId)`: exige `canCompleteExecutionPlan(user)` o lanza `AppError` `PLAN_COMPLETE_FORBIDDEN`.
 * - `recordIntervention(user, request)`: exige rol operario (`EXECUTION_RECORD_FORBIDDEN`) y valida con `recordInterventionSchema`.
 * - `requestInterventionReinspection(user, request)`: exige rol operario (`REINSPECTION_FORBIDDEN`) y valida con `requestInterventionReinspectionSchema`.
 * - `resolveReinspection(user, request)`: exige `canResolveReinspection(user)` (técnico) y valida con `resolveReinspectionSchema`.
 * - `listCompatReinspections`, `getCompatReinspection`, `getSupportTechnicians`: delegación directa.
 *
 * Las autorizaciones finas (plan asignado, línea, propiedad de la intervención) las valida el backend.
 */
export function createExecutionUseCases(repository: ExecutionRepository) {
  return {
    listExecutionPlans: (scope: ExecutionScope): Promise<ExecutionPlan[]> =>
      repository.list(scope),

    getOperatorOverview: async (): Promise<{
      plans: OperatorLinePlans[];
      lines: OperatorLine[];
    }> => {
      const [plans, lines] = await Promise.all([
        repository.getOperatorPlans(),
        repository.getOperatorLines(),
      ]);
      return { plans, lines };
    },

    completeExecutionPlan: (
      user: SessionUser,
      planId: string,
    ): Promise<ExecutionPlan> => {
      if (!canCompleteExecutionPlan(user)) {
        throw new AppError(
          "PLAN_COMPLETE_FORBIDDEN",
          "El cierre del plan corresponde al operario asignado, al jefe de planta o al administrador.",
        );
      }
      return repository.completePlan(planId);
    },

    recordIntervention: async (
      user: SessionUser,
      request: RecordInterventionDto,
    ): Promise<void> => {
      if (!isOperator(user)) {
        throw new AppError(
          "EXECUTION_RECORD_FORBIDDEN",
          "El registro de intervenciones corresponde al operario asignado.",
        );
      }
      const data = validateSchema(recordInterventionSchema, request);
      await repository.recordIntervention(data);
    },

    listPlanInterventions: (
      scope: ExecutionScope,
      planId: string,
    ): Promise<ExecutionIntervention[]> =>
      repository.listPlanInterventions(scope, planId),

    requestInterventionReinspection: (
      user: SessionUser,
      request: RequestInterventionReinspectionDto,
    ): Promise<ExecutionReinspection> => {
      if (!isOperator(user)) {
        throw new AppError(
          "REINSPECTION_FORBIDDEN",
          "La solicitud de reinspección corresponde al operario de la intervención.",
        );
      }
      const data = validateSchema(
        requestInterventionReinspectionSchema,
        request,
      );
      return repository.requestInterventionReinspection({
        interventionId: data.interventionId,
        reason: data.reason,
        ...(data.supportTechnicianId
          ? { supportTechnicianId: data.supportTechnicianId }
          : {}),
      });
    },

    listCompatReinspections: (
      scope: ExecutionScope,
      filters: CompatReinspectionFilters,
    ): Promise<ExecutionReinspection[]> =>
      repository.listCompatReinspections(scope, filters),

    getCompatReinspection: (
      scope: ExecutionScope,
      reinspectionId: string,
    ): Promise<ExecutionReinspection> =>
      repository.getCompatReinspection(scope, reinspectionId),

    resolveReinspection: (
      user: SessionUser,
      request: ResolveReinspectionDto,
    ): Promise<ExecutionReinspection> => {
      if (!canResolveReinspection(user)) {
        throw new AppError(
          "REINSPECTION_RESOLVE_FORBIDDEN",
          "El resultado de la reinspección lo registra un técnico de la línea.",
        );
      }
      const data = validateSchema(resolveReinspectionSchema, request);
      return repository.resolveCompatReinspection({
        reinspectionId: data.reinspectionId,
        manualResult: data.manualResult,
      });
    },

    getSupportTechnicians: (
      scope: ExecutionScope,
      planId: string,
    ): Promise<SupportTechnician[]> =>
      repository.getSupportTechnicians(scope, planId),
  };
}
