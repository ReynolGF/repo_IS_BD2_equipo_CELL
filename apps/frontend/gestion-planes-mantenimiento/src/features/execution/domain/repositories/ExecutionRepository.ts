import type { Role } from "#/features/auth/domain/models/Role";
import type { InterventionResult } from "#/shared/types/domain";
import type {
  CompatManualResult,
  CompatReinspectionFilters,
  ExecutionIntervention,
  ExecutionPlan,
  ExecutionReinspection,
  OperatorLine,
  OperatorLinePlans,
  SupportTechnician,
} from "../entities/executionPlan";

export interface ExecutionScope {
  role: Role;
  operatorId?: string;
  lineIds?: string[];
  userName?: string;
}

export interface RecordInterventionCommand {
  planId: string;
  taskId: string;
  result: InterventionResult;
  notes: string;
}

export interface RequestInterventionReinspectionCommand {
  interventionId: string;
  reason: string;
  supportTechnicianId?: string;
}

export interface ResolveReinspectionCommand {
  reinspectionId: string;
  manualResult: CompatManualResult;
}

export interface ExecutionRepository {
  list(scope: ExecutionScope): Promise<ExecutionPlan[]>;
  completePlan(planId: string): Promise<ExecutionPlan>;
  recordIntervention(command: RecordInterventionCommand): Promise<void>;
  listPlanInterventions(
    scope: ExecutionScope,
    planId: string,
  ): Promise<ExecutionIntervention[]>;
  requestInterventionReinspection(
    command: RequestInterventionReinspectionCommand,
  ): Promise<ExecutionReinspection>;
  listCompatReinspections(
    scope: ExecutionScope,
    filters: CompatReinspectionFilters,
  ): Promise<ExecutionReinspection[]>;
  getCompatReinspection(
    scope: ExecutionScope,
    reinspectionId: string,
  ): Promise<ExecutionReinspection>;
  resolveCompatReinspection(
    command: ResolveReinspectionCommand,
  ): Promise<ExecutionReinspection>;
  getOperatorPlans(): Promise<OperatorLinePlans[]>;
  getOperatorLines(): Promise<OperatorLine[]>;
  getSupportTechnicians(
    scope: ExecutionScope,
    planId: string,
  ): Promise<SupportTechnician[]>;
}
