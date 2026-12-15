import type { Criticality, TaskType } from "#/shared/types/domain";
import type { PlanStatus } from "#/features/plans/domain/entities/plan";

export type SeverityCounts = Record<Criticality, number>;

export interface ReportBarDatum {
  label: string;
  value: number;
  detail?: string;
  percent?: boolean;
}

export interface EquipmentSeverityRow {
  name: string;
  line: string;
  counts: SeverityCounts;
}

export interface OperatorComplianceDatum {
  name: string;
  assigned: number;
  completed: number;
  rate: number;
}

export interface OperatorSeverityGroup {
  criticality: Criticality;
  operators: OperatorComplianceDatum[];
}

export type PieTone =
  | TaskType
  | "system-1"
  | "system-2"
  | "system-3"
  | "system-4"
  | "system-5"
  | "system-6";

export interface ReportPieDatum {
  label: string;
  value: number;
  tone: PieTone;
}

export interface PlanSystemDatum {
  name: string;
  counts: SeverityCounts | null;
}

export interface PlanPerformanceDatum {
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
  systems: PlanSystemDatum[];
  mix: ReportPieDatum[];
  systemShare: ReportPieDatum[];
}

export interface ComplianceDatum {
  total: number;
  completed: number;
  rate: number;
}

export interface ReinspectionTaskDatum {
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

export interface ReinspectionGapDatum {
  operatorId: string;
  operatorName: string;
  shiftName: string;
  operatorRate: number;
  shiftAverage: number;
  gap: number;
  reinspections: number;
  shiftOperators: number | null;
}

export interface ReinspectionCorrelationDatum {
  interventions: number;
  coefficient: number | null;
  interpretation: string;
}

export interface LineReinspectionDatum {
  lineId: string;
  lineName: string;
  correlation: ReinspectionCorrelationDatum | null;
  total: number;
  completed: number;
  rate: number;
  bullets: Array<ComplianceDatum & { criticality: Criticality }>;
  taskTypes: Array<ComplianceDatum & { type: TaskType }>;
  tasks: ReinspectionTaskDatum[];
  gaps: ReinspectionGapDatum[];
}
