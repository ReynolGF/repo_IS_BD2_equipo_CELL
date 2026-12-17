/**
 * Tipos de datos que consumen los gráficos de reportes (barras, pastel, cumplimiento de operarios y desempeño por plan).
 */

import type { PlanStatus, TaskType } from "#/shared/types/domain";
import type { EquipmentSeverityCounts } from "../../../domain/entities/reports";

/**
 * Conteo de tareas por criticidad.
 */
export type SeverityCounts = EquipmentSeverityCounts;

/**
 * Dato de barra horizontal (`label`, `value`, `detail?`, `percent?`).
 */
export interface ReportBarDatum {
  label: string;
  value: number;
  detail?: string;
  percent?: boolean;
}

/**
 * Fila de equipo con conteos por criticidad para el gráfico de barras horizontales.
 */
export interface EquipmentSeverityRow {
  name: string;
  line: string;
  counts: SeverityCounts;
}

/**
 * Dato de cumplimiento por operario (`assigned`, `completed`, `rate`).
 */
export interface OperatorComplianceDatum {
  name: string;
  assigned: number;
  completed: number;
  rate: number;
}

/**
 * Tonos permitidos para porciones de `ReportPieChart`.
 */
export type PieTone =
  | TaskType
  | "system-1"
  | "system-2"
  | "system-3"
  | "system-4"
  | "system-5"
  | "system-6";

/**
 * Dato de porción de pastel (`label`, `value`, `tone`).
 */
export interface ReportPieDatum {
  label: string;
  value: number;
  tone: PieTone;
}

/**
 * Sistema de un plan con conteos por criticidad (o `null` si no se desglosa).
 */
export interface PlanSystemDatum {
  name: string;
  counts: SeverityCounts | null;
}

/**
 * Plan con datos para la tarjeta de desempeño (mezcla, sistemas, motivos y distribución).
 */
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
