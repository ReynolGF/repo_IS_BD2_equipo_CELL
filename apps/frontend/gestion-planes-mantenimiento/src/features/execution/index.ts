import { CompleteExecutionPlanUseCase } from "./application/use-cases/CompleteExecutionPlanUseCase";
import { GetCompatReinspectionUseCase } from "./application/use-cases/GetCompatReinspectionUseCase";
import { GetOperatorOverviewUseCase } from "./application/use-cases/GetOperatorOverviewUseCase";
import { GetSupportTechniciansUseCase } from "./application/use-cases/GetSupportTechniciansUseCase";
import { ListCompatReinspectionsUseCase } from "./application/use-cases/ListCompatReinspectionsUseCase";
import { ListExecutionPlansUseCase } from "./application/use-cases/ListExecutionPlansUseCase";
import { ListPlanInterventionsUseCase } from "./application/use-cases/ListPlanInterventionsUseCase";
import { RecordInterventionUseCase } from "./application/use-cases/RecordInterventionUseCase";
import { RequestInterventionReinspectionUseCase } from "./application/use-cases/RequestInterventionReinspectionUseCase";
import { ResolveReinspectionUseCase } from "./application/use-cases/ResolveReinspectionUseCase";
import { ExecutionService } from "./infrastructure/services/ExecutionService";

const executionRepository = new ExecutionService();

export const listExecutionPlans = new ListExecutionPlansUseCase(
  executionRepository,
);
export const getOperatorOverview = new GetOperatorOverviewUseCase(
  executionRepository,
);
export const completeExecutionPlan = new CompleteExecutionPlanUseCase(
  executionRepository,
);
export const recordIntervention = new RecordInterventionUseCase(
  executionRepository,
);
export const listPlanInterventions = new ListPlanInterventionsUseCase(
  executionRepository,
);
export const requestInterventionReinspection =
  new RequestInterventionReinspectionUseCase(executionRepository);
export const listCompatReinspections = new ListCompatReinspectionsUseCase(
  executionRepository,
);
export const getCompatReinspection = new GetCompatReinspectionUseCase(
  executionRepository,
);
export const resolveReinspection = new ResolveReinspectionUseCase(
  executionRepository,
);
export const getSupportTechnicians = new GetSupportTechniciansUseCase(
  executionRepository,
);

export { ExecutionPage } from "./presentation/pages/ExecutionPage";
export { ReinspectionsPage } from "./presentation/pages/ReinspectionsPage";
export { PlanInterventionsPanel } from "./presentation/components/PlanInterventionsPanel";
export type { ExecutionSearch } from "./presentation/pages/ExecutionPage";
export type { ExecutionPlan } from "./domain/entities/executionPlan";
