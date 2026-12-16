/**
 * Modelos de dominio de los seis reportes (planes generados, tareas ejecutadas, planes validados, desempeño de operarios, desempeño por plan y criticidad/reinspecciones), sus filas, gráficos y resúmenes.
 */

import type { Criticality, PlanStatus, TaskType } from "#/shared/types/domain";

/**
 * Periodos de análisis permitidos: 30, 90 o 365 días.
 */
export type ReportDays = 30 | 90 | 365;

/**
 * Filtro común de reportes: `lineId` opcional, `days` y alcance de líneas visibles.
 *
 * `lineIds` lo añade la capa de presentación para roles distintos de admin/jefe (técnico y
 * operario): contiene los identificadores de las líneas que el backend le permite consultar
 * (`lineIds` de la sesión). Si se omite, el backend aplica su propio alcance por rol.
 */
export interface ReportFilter {
  lineId?: string;
  days: ReportDays;
  lineIds?: string[];
}

interface ReportChartDatum {
  label: string;
  value: number;
  color?: string;
}

/**
 * Fila de plan generado con parámetros, estado, criticidad, equilibrio y sistemas cubiertos.
 */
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

/**
 * Reporte 01: filas, gráfico por línea y resumen (`plans`, `tasks`, `lines`).
 */
export interface GeneratedPlanReport {
  rows: GeneratedPlanReportRow[];
  chart: ReportChartDatum[];
  summary: {
    plans: number;
    tasks: number;
    lines: number;
  };
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`EquipmentSeverityCounts`).
 */
export type EquipmentSeverityCounts = Record<Criticality, number>;

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`EquipmentSeverityRow`).
 */
export interface EquipmentSeverityRow {
  name: string;
  lineName: string;
  counts: EquipmentSeverityCounts;
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`ExecutedTaskReportRow`).
 */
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

/**
 * Reporte 02: ranking de tareas ejecutadas, ejecuciones por equipo/criticidad y resumen.
 */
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

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`ValidatedPlanReportRow`).
 */
export interface ValidatedPlanReportRow {
  planId: string;
  planCode: string;
  planStatus: PlanStatus;
  planCreatedAt: Date | null;
  planCreatedByName: string | null;
  planCriticality: Criticality | null;
  lineName: string;
  reviewerId: string;
  reviewerName: string;
  reviewedAt: Date;
  observations: string;
}

/**
 * Reporte 03: validaciones por revisor con datos enriquecidos del plan y resumen.
 */
export interface ValidatedPlanReport {
  rows: ValidatedPlanReportRow[];
  chart: ReportChartDatum[];
  summary: {
    validated: number;
    reviewers: number;
    latest: Date | null;
  };
}

interface OperatorSeverityDatum {
  name: string;
  assigned: number;
  completed: number;
  rate: number;
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`OperatorSeverityGroup`).
 */
export interface OperatorSeverityGroup {
  criticality: Criticality;
  operators: OperatorSeverityDatum[];
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`OperatorSeverityRow`).
 */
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

/**
 * Reporte 04: cumplimiento por plan/operario/criticidad, grupos por criticidad y resumen.
 */
export interface OperatorSeverityReport {
  rows: OperatorSeverityRow[];
  severityGroups: OperatorSeverityGroup[];
  summary: {
    operators: number;
    assigned: number;
    completed: number;
  };
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`PlanPerformanceSystem`).
 */
export interface PlanPerformanceSystem {
  name: string;
  /** El backend no desglosa criticidad por sistema dentro de cada plan. */
  counts: EquipmentSeverityCounts | null;
}

interface PlanPerformanceDistribution {
  type: TaskType;
  value: number;
}

interface PlanPerformanceSystemShare {
  name: string;
  value: number;
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`PlanPerformancePlan`).
 */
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

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`PlanPerformanceRow`).
 */
export interface PlanPerformanceRow {
  planId: string;
  planCode: string;
  lineName: string;
  systemName: string;
  tasks: number;
  counts: EquipmentSeverityCounts | null;
}

/**
 * Reporte 05: detalle por plan (sistemas, mezcla real, motivos de desequilibrio) y filas plan-sistema.
 */
export interface PlanPerformanceReport {
  plans: PlanPerformancePlan[];
  rows: PlanPerformanceRow[];
  summary: {
    plans: number;
    tasks: number;
    systems: number;
  };
}

interface ComplianceBreakdown {
  total: number;
  completed: number;
  rate: number;
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`LineReinspectionBullet`).
 */
export interface LineReinspectionBullet extends ComplianceBreakdown {
  criticality: Criticality;
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`LineReinspectionTaskType`).
 */
export interface LineReinspectionTaskType extends ComplianceBreakdown {
  type: TaskType;
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`ReinspectionTaskRow`).
 */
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

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`ReinspectionGapRow`).
 */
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

interface ReinspectionCorrelation {
  interventions: number;
  coefficient: number | null;
  interpretation: string;
}

/**
 * Tipo TypeScript que describe los modelos de dominio de reportes (`LineReinspectionSection`).
 */
export interface LineReinspectionSection extends ComplianceBreakdown {
  lineId: string;
  lineName: string;
  correlation: ReinspectionCorrelation | null;
  bullets: LineReinspectionBullet[];
  taskTypes: LineReinspectionTaskType[];
  tasks: ReinspectionTaskRow[];
  gaps: ReinspectionGapRow[];
}

/**
 * Reporte 06: secciones por línea con correlación de Pearson, cumplimiento por criticidad/tipo, top 10 de incumplimiento y brecha de reinspección por turno.
 */
export interface CriticalityReinspectionReport {
  lines: LineReinspectionSection[];
  summary: {
    lines: number;
    interventions: number;
    reinspections: number;
  };
}
