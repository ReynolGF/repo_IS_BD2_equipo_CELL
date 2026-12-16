/** Contratos de la API para los endpoints ``GET /reports/*`` y apoyos de consulta. */

export type BackendReportKind =
  | "line-plans"
  | "top-tasks"
  | "validated-plans"
  | "operator-performance"
  | "lines-comparison"
  | "criticality-performance"
  | "top-non-compliance"
  | "reinspection-vs-shift";

export interface BackendReportQuery {
  id_line?: string;
  id_plan?: string;
  id_technician?: string;
  limit?: number;
  only_final?: boolean;
  sort_by?: string;
  order?: "asc" | "desc";
}

type BackendReportColumnType =
  | "text"
  | "number"
  | "percent"
  | "date"
  | "boolean";

interface BackendReportColumn {
  key: string;
  label: string;
  type: BackendReportColumnType;
}

export interface BackendReportTable {
  name: string;
  title: string;
  columns: BackendReportColumn[];
  rows: Array<Record<string, unknown>>;
}

interface BackendReportChartSeries {
  name: string;
  values: Array<number | null>;
}

interface BackendReportChart {
  kind: "bar" | "line";
  title: string;
  labels: string[];
  series: BackendReportChartSeries[];
}

export interface BackendReport {
  title: string;
  generated_at: string;
  filters: Record<string, unknown>;
  tables: BackendReportTable[];
  chart: BackendReportChart | null;
}

/** Usuario técnico tal como lo devuelve ``GET /users?occupation=technician``. */
export interface TechnicianUserAPI {
  id_user: number;
  name: string;
  occupation: "technician";
  is_active: boolean;
  id_technician: number | null;
}

/** Plan resumido tal como lo devuelve ``GET /plans`` y ``GET /operators/me/plans``. */
export interface ReportPlanSummaryAPI {
  id_plan: number;
  creation_date: string;
  status: string;
  criticality_level: string;
  id_line: number;
  line_name: string;
  id_creator_technician: number;
  creator_name: string;
}

export interface ReportPlanTaskAPI {
  id_task: number;
  description: string;
  type: string;
  criticality_level: string;
  id_equipment: number;
  equipment_name: string;
  id_creator_technician: number;
  creator_name: string;
}

interface ReportPlanValidationAPI {
  id_validation?: number;
  validation_date?: string;
  observations?: string | null;
  id_technician: number;
  technician_name: string;
}

/** Detalle de plan usado para descubrir revisores y tareas del plan. */
export interface ReportPlanDetailAPI extends ReportPlanSummaryAPI {
  tasks: ReportPlanTaskAPI[];
  validations: ReportPlanValidationAPI[];
}

export interface ReportInterventionAPI {
  id_intervention: number;
  occurred_at: string;
  result: "fulfilled" | "partial" | "unfulfilled";
  observations: string | null;
  id_plan: number;
  id_task: number;
  task_description: string;
  id_operator: number;
  operator_name: string;
}

export interface ReportAssignmentAPI {
  id_operator: number;
  operator_name: string;
  assignment_date: string;
  id_plan: number;
}

export interface LineOperatorAPI {
  id_operator: number;
  id_user: number;
  name: string;
  shift: string;
  is_active: boolean;
}

export interface ReportReinspectionAPI {
  id_reinspection: number;
  request_date: string;
  id_plan: number;
  id_task: number;
  id_operator: number;
  operator_name: string;
}
