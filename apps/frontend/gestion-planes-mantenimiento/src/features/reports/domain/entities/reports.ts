import type { Criticality, TaskType } from "#/shared/types/domain";
import type { PlanStatus } from "#/features/plans/domain/entities/plan";

export type ReportDays = 30 | 90 | 365;

export interface ReportFilter {
  lineId?: string;
  days: ReportDays;
}

export interface ReportChartDatum {
  label: string;
  value: number;
  color?: string;
}

export interface GeneratedPlanReportRow {
  id: string;
  code: string;
  lineName: string;
  createdByName: string;
  createdAt: Date;
  status: PlanStatus;
  criticality: Criticality;
  preventiveShare: number;
  correctiveShare: number;
  predictiveShare: number;
  systemCoverage: number;
  totalTasks: number;
  tasksCount: number;
  /** Equilibrio calculado por el reporte de comparación de planes; null si no está disponible. */
  balance: boolean | null;
  systems: string[];
}

export interface GeneratedPlanReport {
  rows: GeneratedPlanReportRow[];
  chart: ReportChartDatum[];
  summary: {
    plans: number;
    tasks: number;
    lines: number;
  };
}

export type EquipmentSeverityCounts = Record<Criticality, number>;

export interface EquipmentSeverityRow {
  name: string;
  lineName: string;
  counts: EquipmentSeverityCounts;
}

export interface ExecutedTaskReportRow {
  taskId: string;
  title: string;
  type: TaskType;
  criticality: Criticality;
  equipmentName: string;
  lineName: string;
  creatorName: string;
  planCodes: string[];
  lastExecutedAt: Date | null;
  executions: number;
  fulfilled: number;
  complianceRate: number | null;
}

export interface ExecutedTaskReport {
  rows: ExecutedTaskReportRow[];
  chart: ReportChartDatum[];
  equipment: EquipmentSeverityRow[];
  summary: {
    tasks: number;
    executions: number;
    systems: number;
  };
}

export interface ValidatedPlanReportRow {
  planId: string;
  planCode: string;
  planStatus: PlanStatus;
  planCreatedAt: Date | null;
  planCreatedByName: string | null;
  planCriticality: Criticality | null;
  lineName: string;
  reviewerName: string;
  reviewedAt: Date;
  observations: string;
}

export interface ValidatedPlanReport {
  rows: ValidatedPlanReportRow[];
  chart: ReportChartDatum[];
  summary: {
    validated: number;
    reviewers: number;
    latest: Date | null;
  };
}

export interface OperatorSeverityDatum {
  name: string;
  assigned: number;
  completed: number;
  rate: number;
}

export interface OperatorSeverityGroup {
  criticality: Criticality;
  operators: OperatorSeverityDatum[];
}

export interface OperatorSeverityRow {
  planId: string;
  planCode: string;
  lineName: string;
  operatorId: string;
  operatorName: string;
  criticality: Criticality;
  /** Intervenciones registradas para el operario en el plan. */
  tasks: number;
  /** Intervenciones cumplidas para el operario en el plan. */
  completed: number;
  compliance: number;
  /** Tareas distintas del plan con intervención cumplida / tareas del plan. */
  taskCompliance: number | null;
}

export interface OperatorSeverityReport {
  rows: OperatorSeverityRow[];
  severityGroups: OperatorSeverityGroup[];
  summary: {
    operators: number;
    assigned: number;
    completed: number;
  };
}

export interface PlanPerformanceSystem {
  name: string;
  /** El backend no desglosa criticidad por sistema dentro de cada plan. */
  counts: EquipmentSeverityCounts | null;
}

export interface PlanPerformanceDistribution {
  type: TaskType;
  value: number;
}

export interface PlanPerformanceSystemShare {
  name: string;
  value: number;
}

export interface PlanPerformancePlan {
  id: string;
  code: string;
  name: string | null;
  lineName: string;
  status: PlanStatus;
  createdAt: Date | null;
  createdByName: string | null;
  reasons: string[];
  systemsCovered: number | null;
  systemsCoverageRequested: number | null;
  total: number;
  systems: PlanPerformanceSystem[];
  mix: PlanPerformanceDistribution[];
  systemShare: PlanPerformanceSystemShare[];
}

export interface PlanPerformanceRow {
  planId: string;
  planCode: string;
  lineName: string;
  systemName: string;
  tasks: number;
  counts: EquipmentSeverityCounts | null;
}

export interface PlanPerformanceReport {
  plans: PlanPerformancePlan[];
  rows: PlanPerformanceRow[];
  summary: {
    plans: number;
    tasks: number;
    systems: number;
  };
}

export interface ComplianceBreakdown {
  total: number;
  completed: number;
  rate: number;
}

export interface LineReinspectionBullet extends ComplianceBreakdown {
  criticality: Criticality;
}

export interface LineReinspectionTaskType extends ComplianceBreakdown {
  type: TaskType;
}

export interface ReinspectionTaskRow {
  taskId: string;
  title: string;
  lineName: string;
  system: string;
  type: TaskType;
  criticality: Criticality;
  authorName: string;
  assigned: number;
  completed: number;
  nonCompliance: number;
}

export interface ReinspectionGapRow {
  operatorId: string;
  operatorName: string;
  shiftName: string;
  operatorRate: number;
  shiftAverage: number;
  gap: number;
  reinspections: number;
  shiftOperators: number | null;
}

export interface ReinspectionCorrelation {
  interventions: number;
  coefficient: number | null;
  interpretation: string;
}

export interface LineReinspectionSection extends ComplianceBreakdown {
  lineId: string;
  lineName: string;
  correlation: ReinspectionCorrelation | null;
  bullets: LineReinspectionBullet[];
  taskTypes: LineReinspectionTaskType[];
  tasks: ReinspectionTaskRow[];
  gaps: ReinspectionGapRow[];
}

export interface CriticalityReinspectionReport {
  lines: LineReinspectionSection[];
  summary: {
    lines: number;
    interventions: number;
    reinspections: number;
  };
}
