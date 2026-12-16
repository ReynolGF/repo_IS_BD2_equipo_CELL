import type { PlanStatus, TaskType } from "#/shared/types/domain";
import type { EquipmentSeverityCounts } from "../../../domain/entities/reports";

export type SeverityCounts = EquipmentSeverityCounts;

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
