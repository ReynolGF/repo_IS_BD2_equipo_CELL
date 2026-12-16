/**
 * Claves de caché de TanStack Query.
 *
 * Cada dominio expone `all` (prefijo para invalidar todo el dominio) y funciones
 * para sus variantes, evitando strings duplicados y errores de invalidación.
 */

export const dashboardKeys = {
  all: ["dashboard"] as const,
  summary: (role: string, lines: string[], operatorId?: string) =>
    ["dashboard", "summary", role, lines, operatorId ?? ""] as const,
};

export const lineKeys = {
  all: ["lines"] as const,
  list: () => ["lines", "list"] as const,
  detail: (id: string) => ["lines", "detail", id] as const,
};

export const systemKeys = {
  all: ["systems"] as const,
  list: (includeCriticality: boolean) =>
    ["systems", "list", includeCriticality] as const,
  detail: (id: string) => ["systems", "detail", id] as const,
};

export const taskKeys = {
  all: ["tasks"] as const,
  list: () => ["tasks", "list"] as const,
  detail: (id: string) => ["tasks", "detail", id] as const,
};

export const operatorKeys = {
  all: ["operators"] as const,
  list: () => ["operators", "list"] as const,
  detail: (id: string) => ["operators", "detail", id] as const,
};

export const technicianKeys = {
  all: ["technicians"] as const,
  list: () => ["technicians", "list"] as const,
  detail: (id: string) => ["technicians", "detail", id] as const,
};

export const shiftKeys = {
  all: ["shifts"] as const,
};

export const planKeys = {
  all: ["plans"] as const,
  list: () => ["plans", "list"] as const,
  detail: (id: string) => ["plans", "detail", id] as const,
};

export interface ExecutionKeyScope {
  role?: string;
  operatorId?: string;
  lineIds?: string[];
}

export const executionKeys = {
  all: ["execution"] as const,
  list: (scope: ExecutionKeyScope | null) =>
    [
      "execution",
      "list",
      scope?.role ?? "guest",
      scope?.operatorId ?? "",
      scope?.lineIds?.join(",") ?? "",
    ] as const,
  operatorOverview: (operatorId?: string) =>
    ["execution", "operator-overview", operatorId ?? "guest"] as const,
  planInterventions: (
    planId: string | undefined,
    scope: ExecutionKeyScope | null,
  ) =>
    [
      "execution",
      "plan-interventions",
      planId ?? "",
      scope?.role ?? "guest",
      scope?.operatorId ?? "",
    ] as const,
  supportTechnicians: (
    planId: string | undefined,
    scope: ExecutionKeyScope | null,
  ) =>
    [
      "execution",
      "support-technicians",
      planId ?? "",
      scope?.role ?? "guest",
    ] as const,
  compatReinspections: (
    filters: { status?: string; planId?: string },
    scope: ExecutionKeyScope | null,
  ) =>
    [
      "execution",
      "compat-reinspections",
      filters.status ?? "",
      filters.planId ?? "",
      scope?.role ?? "guest",
      scope?.operatorId ?? "",
      scope?.lineIds?.join(",") ?? "",
    ] as const,
  compatReinspection: (
    reinspectionId: string | undefined,
    scope: ExecutionKeyScope | null,
  ) =>
    [
      "execution",
      "compat-reinspection",
      reinspectionId ?? "",
      scope?.role ?? "guest",
      scope?.operatorId ?? "",
    ] as const,
};

type ReportKey =
  | "generated-plans"
  | "executed-tasks"
  | "validated-plans"
  | "operator-severity"
  | "plan-performance"
  | "criticality-reinspection";

function reportKey<F>(kind: ReportKey, filter: F) {
  return ["reports", kind, filter] as const;
}

export const reportKeys = {
  all: ["reports"] as const,
  generatedPlans: <F>(filter: F) => reportKey("generated-plans", filter),
  mostExecutedTasks: <F>(filter: F) => reportKey("executed-tasks", filter),
  validatedPlans: <F>(filter: F) => reportKey("validated-plans", filter),
  operatorSeverity: <F>(filter: F) => reportKey("operator-severity", filter),
  planPerformance: <F>(filter: F) => reportKey("plan-performance", filter),
  criticalityReinspection: <F>(filter: F) =>
    reportKey("criticality-reinspection", filter),
};

export const sensorKeys = {
  all: ["sensors"] as const,
  live: <Q, S>(query: Q, scope: S) => ["sensors", "live", query, scope] as const,
  history: <Q, S>(query: Q, scope: S) =>
    ["sensors", "history", query, scope] as const,
};

export const sensorReadingKeys = {
  all: ["sensor-readings"] as const,
  statusAll: ["sensor-readings", "status"] as const,
  statusSystem: (systemId: string) =>
    ["sensor-readings", "status", "system", systemId] as const,
  statusLine: (lineId: string) =>
    ["sensor-readings", "status", "line", lineId] as const,
  statsSystem: <Q>(systemId: string, query: Q) =>
    ["sensor-readings", "stats", "system", systemId, query] as const,
  statsLine: <Q>(lineId: string, query: Q) =>
    ["sensor-readings", "stats", "line", lineId, query] as const,
  rejected: <Q>(systemId: string, query: Q) =>
    ["sensor-readings", "rejected", systemId, query] as const,
  system: <Q>(systemId: string, query: Q) =>
    ["sensor-readings", "system", systemId, query] as const,
};
