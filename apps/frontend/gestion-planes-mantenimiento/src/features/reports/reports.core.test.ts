import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CRITICALITY_DISPLAY_ORDER,
  asBoolean,
  asDate,
  asNullableDate,
  asNullableNumber,
  asNumber,
  asString,
  cutoffDate,
  describeCorrelation,
  formatPlanCode,
  mapCriticality,
  mapPlanStatus,
  mapShift,
  mapShiftKey,
  mapTaskType,
  round1,
  tableRows,
  toPlanInfo,
} from "./infrastructure/reports/reportUtils";
import {
  accumulateIntervention,
  buildLineSection,
  createLineAccumulator,
} from "./infrastructure/reports/reinspectionAccumulator";
import { getGeneratedPlansReport } from "./infrastructure/reports/generatedPlansReport";
import { getValidatedPlansReport } from "./infrastructure/reports/validatedPlansReport";
import { getMostExecutedTasksReport } from "./infrastructure/reports/executedTasksReport";
import { getOperatorSeverityReport } from "./infrastructure/reports/operatorSeverityReport";
import { getPlanPerformanceReport } from "./infrastructure/reports/planPerformanceReport";
import { getCriticalityReinspectionReport } from "./infrastructure/reports/criticalityReinspectionReport";
import { pdfSortParams } from "./application/strategies/pdf/pdfSortParams";
import { generatedPlansPdfStrategy } from "./application/strategies/pdf/generatedPlansPdfStrategy";
import { validatedPlansPdfStrategy } from "./application/strategies/pdf/validatedPlansPdfStrategy";
import { mostExecutedTasksPdfStrategy } from "./application/strategies/pdf/mostExecutedTasksPdfStrategy";
import { operatorPerformancePdfStrategy } from "./application/strategies/pdf/operatorPerformancePdfStrategy";
import { planPerformancePdfStrategy } from "./application/strategies/pdf/planPerformancePdfStrategy";
import { criticalityReinspectionsPdfStrategy } from "./application/strategies/pdf/criticalityReinspectionsPdfStrategy";
import {
  PDF_STRATEGY_REGISTRY,
  getPdfStrategy,
} from "./application/strategies/pdf/pdfStrategyRegistry";
import { ReportService } from "./infrastructure/services/ReportService";
import { ReportGateway } from "./infrastructure/services/ReportGateway";
import type {
  BackendReport,
  BackendReportKind,
  BackendReportQuery,
  ReportPlanDetailAPI,
  ReportPlanSummaryAPI,
  ReportInterventionAPI,
  ReportReinspectionAPI,
} from "./infrastructure/mappers/ReportAPI";
import type { ReportFilter } from "./domain/entities/reports";
import type { HttpClient } from "#/shared/http/httpClient";

afterEach(() => {
  vi.useRealTimers();
});

function daysAgo(days: number, hour = 12): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

function backendReport(tables: Record<string, Array<Record<string, unknown>>> = {}): BackendReport {
  return {
    title: "Reporte",
    generated_at: daysAgo(0),
    filters: {},
    tables: Object.entries(tables).map(([name, rows]) => ({
      name,
      title: name,
      columns: [],
      rows,
    })),
    chart: null,
  };
}

function fakeGateway(overrides: Partial<Record<keyof ReportGateway, unknown>> = {}) {
  const gateway = {
    getReportPdf: vi.fn(),
    fetchReport: vi.fn(
      async (_kind: BackendReportKind, _query: BackendReportQuery) =>
        backendReport(),
    ),
    loadLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
    resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
    toLoadedPlan: vi.fn(),
    loadAllPlanSummaries: vi.fn(async () => []),
    loadPlanInfoMap: vi.fn(async () => new Map()),
    loadPlanDetails: vi.fn(async () => new Map()),
    loadPlanInterventions: vi.fn(async () => new Map()),
    loadPlanAssignments: vi.fn(async () => []),
    loadLineOperators: vi.fn(async () => []),
    loadOperatorShifts: vi.fn(async () => new Map()),
    loadAllReinspections: vi.fn(async () => []),
    loadTechnicians: vi.fn(async () => []),
  };
  for (const [key, value] of Object.entries(overrides)) {
    (gateway as Record<string, unknown>)[key] = value;
  }
  return gateway as unknown as typeof gateway & ReportGateway;
}

const summaryApi = (
  id: number,
  overrides: Partial<ReportPlanSummaryAPI> = {},
): ReportPlanSummaryAPI => ({
  id_plan: id,
  creation_date: daysAgo(5),
  status: "approved",
  criticality_level: "medium",
  id_line: 1,
  line_name: "Línea 1",
  id_creator_technician: 10,
  creator_name: "Laura",
  ...overrides,
});

const detailApi = (
  id: number,
  tasks: ReportPlanDetailAPI["tasks"],
  overrides: Partial<ReportPlanDetailAPI> = {},
): ReportPlanDetailAPI => ({
  ...summaryApi(id),
  tasks,
  validations: [],
  ...overrides,
});

const taskApi = (
  id: number,
  overrides: Partial<ReportPlanDetailAPI["tasks"][number]> = {},
) => ({
  id_task: id,
  description: `Tarea ${id}`,
  type: "preventive",
  criticality_level: "medium",
  id_equipment: 1,
  equipment_name: "Bomba",
  id_creator_technician: 10,
  creator_name: "Laura",
  ...overrides,
});

const interventionReport = (
  taskId: number,
  overrides: Partial<ReportInterventionAPI> = {},
): ReportInterventionAPI => ({
  id_intervention: taskId,
  occurred_at: daysAgo(1),
  result: "fulfilled",
  observations: null,
  id_plan: 1,
  id_task: taskId,
  task_description: `Tarea ${taskId}`,
  id_operator: 20,
  operator_name: "Carlos",
  ...overrides,
});

const loadedPlan = (id: number, overrides: Partial<{
  lineId: string;
  lineName: string;
  createdAt: Date | null;
  createdByName: string;
  status: string;
  code: string;
}> = {}) => ({
  id: String(id),
  lineId: "1",
  lineName: "Línea 1",
  createdAt: new Date(daysAgo(5)),
  createdByName: "Laura",
  status: "approved",
  code: `PM-2026-${String(id).padStart(3, "0")}`,
  ...overrides,
});

describe("reportUtils", () => {
  it("tableRows y accesores toleran datos nulos, vacíos y tipos inesperados", () => {
    expect(tableRows(null, "plans")).toEqual([]);
    expect(tableRows(backendReport({ plans: [{ id_plan: 1 }] }), "plans")).toEqual([
      { id_plan: 1 },
    ]);
    expect(tableRows(backendReport({ plans: [] }), "otra")).toEqual([]);

    expect(asString("  hola  ")).toBe("hola");
    expect(asString("   ")).toBe("");
    expect(asString(null, "fallback")).toBe("fallback");
    expect(asString(undefined, "fallback")).toBe("fallback");
    expect(asString(42)).toBe("42");

    expect(asNumber(3.5)).toBe(3.5);
    expect(asNumber(" 4.5 ")).toBe(4.5);
    expect(asNumber(" 4,5 ", 9)).toBe(9);
    expect(asNumber("   ", 9)).toBe(9);
    expect(asNumber("abc", 9)).toBe(9);
    expect(asNumber(Number.NaN, 9)).toBe(9);
    expect(asNumber(Number.POSITIVE_INFINITY, 9)).toBe(9);
    expect(asNumber(true, 9)).toBe(9);

    expect(asNullableNumber(" 7 ")).toBe(7);
    expect(asNullableNumber("x")).toBeNull();
    expect(asNullableNumber(null)).toBeNull();

    expect(asBoolean(true)).toBe(true);
    expect(asBoolean("FALSE")).toBe(false);
    expect(asBoolean("True")).toBe(true);
    expect(asBoolean(" true ")).toBeNull();
    expect(asBoolean(1)).toBeNull();

    const date = new Date("2026-06-15T10:00:00.000Z");
    expect(asNullableDate(date)).toBe(date);
    expect(asNullableDate(new Date("invalid"))).toBeNull();
    expect(asNullableDate("2026-06-15T10:00:00.000Z")).toEqual(date);
    expect(asNullableDate("")).toBeNull();
    expect(asNullableDate("no-fecha")).toBeNull();
    expect(asNullableDate(null)).toBeNull();
    expect(asDate("no-fecha")).toEqual(new Date(0));
    expect(round1(1.24)).toBe(1.2);
    expect(round1(1.26)).toBe(1.3);
  });

  it("cutoffDate devuelve el inicio del día hace N días", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15, 15, 30, 45));
    const cutoff = cutoffDate(30);
    expect(cutoff.getFullYear()).toBe(2026);
    expect(cutoff.getMonth()).toBe(4);
    expect(cutoff.getDate()).toBe(16);
    expect(cutoff.getHours()).toBe(0);
    expect(cutoff.getMinutes()).toBe(0);
    expect(cutoff.getSeconds()).toBe(0);
    expect(cutoff.getMilliseconds()).toBe(0);
  });

  it("mapea criticidad, tipo de tarea, estado de plan, turnos y códigos", () => {
    expect(CRITICALITY_DISPLAY_ORDER).toEqual(["high", "medium", "low"]);
    expect(mapCriticality(" HIGH ")).toBe("high");
    expect(mapCriticality("alta")).toBe("high");
    expect(mapCriticality("media")).toBe("medium");
    expect(mapCriticality("medium")).toBe("medium");
    expect(mapCriticality("baja")).toBe("low");
    expect(mapCriticality("desconocida")).toBe("low");

    expect(mapTaskType("corrective")).toBe("corrective");
    expect(mapTaskType("Correctivo")).toBe("corrective");
    expect(mapTaskType("predictive")).toBe("predictive");
    expect(mapTaskType("predictivo")).toBe("predictive");
    expect(mapTaskType("preventive")).toBe("preventive");
    expect(mapTaskType("otro")).toBe("preventive");

    const statusCases: Array<[string, string]> = [
      ["generated", "borrador"],
      ["borrador", "borrador"],
      ["validated", "pendiente-revision"],
      ["pendiente-revision", "pendiente-revision"],
      ["approved", "aprobado"],
      ["aprobado", "aprobado"],
      ["assigned", "asignado"],
      ["asignado", "asignado"],
      ["in_execution", "en-ejecucion"],
      ["en-ejecucion", "en-ejecucion"],
      ["completed", "completado"],
      ["completado", "completado"],
      ["rejected", "rechazado"],
      ["rechazado", "rechazado"],
      ["? ", "borrador"],
    ];
    for (const [input, expected] of statusCases) {
      expect(mapPlanStatus(input)).toBe(expected);
    }

    expect(mapShift("morning")).toBe("Mañana");
    expect(mapShift("afternoon")).toBe("Tarde");
    expect(mapShift("night")).toBe("Noche");
    expect(mapShift("otro")).toBe("otro");
    expect(mapShift(null)).toBe("—");
    expect(mapShiftKey("Morning")).toBe("morning");
    expect(mapShiftKey("afternoon")).toBe("afternoon");
    expect(mapShiftKey("night")).toBe("night");
    expect(mapShiftKey("tarde")).toBeNull();

    expect(formatPlanCode("7", null)).toBe("Plan #7");
    const created = new Date(2026, 5, 15, 10);
    expect(formatPlanCode("7", created)).toBe("PM-2026-007");
    expect(formatPlanCode("1234", created)).toBe("PM-2026-1234");
  });

  it("toPlanInfo normaliza campos y describe correlaciones con límites exactos", () => {
    const info = toPlanInfo(summaryApi(7, { creator_name: "", criticality_level: "" }));
    expect(info).toMatchObject({
      id: "7",
      code: "PM-2026-007",
      lineId: "1",
      lineName: "Línea 1",
      createdByName: "—",
      status: "aprobado",
      criticality: null,
    });
    expect(toPlanInfo(summaryApi(8, { line_name: "", criticality_level: "alta" }))).toMatchObject({
      lineName: "Línea",
      criticality: "high",
    });

    expect(describeCorrelation(null)).toBe("datos insuficientes");
    expect(describeCorrelation(0)).toBe("sin correlación apreciable");
    expect(describeCorrelation(0.099)).toBe("sin correlación apreciable");
    expect(describeCorrelation(0.1)).toBe("débil positiva");
    expect(describeCorrelation(-0.299)).toBe("débil negativa");
    expect(describeCorrelation(0.3)).toBe("moderada positiva");
    expect(describeCorrelation(-0.599)).toBe("moderada negativa");
    expect(describeCorrelation(0.6)).toBe("fuerte positiva");
    expect(describeCorrelation(-1)).toBe("fuerte negativa");
  });
});

describe("reinspectionAccumulator", () => {
  it("acumula intervenciones por criticidad, tipo, tarea, operario y sumas de correlación", () => {
    const acc = createLineAccumulator();
    accumulateIntervention(
      acc,
      taskApi(100, { type: "preventive", criticality_level: "high" }),
      interventionReport(100, { result: "fulfilled", id_operator: 20, operator_name: "Carlos" }),
    );
    accumulateIntervention(
      acc,
      taskApi(100, { type: "preventive", criticality_level: "high" }),
      interventionReport(101, { result: "partial", id_operator: 21, operator_name: "" }),
    );
    accumulateIntervention(
      acc,
      taskApi(101, {
        type: "corrective",
        criticality_level: "low",
        description: "",
        equipment_name: "",
        creator_name: "",
      }),
      interventionReport(102, { result: "unfulfilled", id_operator: 20, operator_name: "Carlos" }),
    );
    expect(acc.criticality.high).toEqual({ total: 2, completed: 1 });
    expect(acc.criticality.low).toEqual({ total: 1, completed: 0 });
    expect(acc.criticality.medium).toEqual({ total: 0, completed: 0 });
    expect(acc.types.preventive).toEqual({ total: 2, completed: 1 });
    expect(acc.types.corrective).toEqual({ total: 1, completed: 0 });
    expect(acc.tasks.get("100")).toMatchObject({
      title: "Tarea 100",
      assigned: 2,
      completed: 1,
      criticality: "high",
      authorName: "Laura",
    });
    expect(acc.tasks.get("101")).toMatchObject({
      title: "Sin descripción",
      system: "—",
      authorName: "—",
      assigned: 1,
      completed: 0,
    });
    expect(acc.operators.get("20")).toMatchObject({
      name: "Carlos",
      interventions: 2,
      fulfilled: 1,
    });
    expect(acc.operators.get("21")).toMatchObject({
      name: "—",
      interventions: 1,
      fulfilled: 0,
    });
    expect(acc.n).toBe(3);
    expect(acc.sumX).toBe(3 + 3 + 1);
    expect(acc.sumY).toBe(1 + 0 + 0);
    expect(acc.sumXY).toBe(3);
  });

  it("construye la sección con bullets, tipos, tareas, correlación perfecta y brecha por turno", () => {
    const acc = createLineAccumulator();
    accumulateIntervention(
      acc,
      taskApi(100, { type: "preventive", criticality_level: "high", equipment_name: "Bomba" }),
      interventionReport(100, { result: "fulfilled", id_operator: 20, operator_name: "Carlos" }),
    );
    accumulateIntervention(
      acc,
      taskApi(101, { type: "corrective", criticality_level: "low", equipment_name: "Motor" }),
      interventionReport(101, { result: "unfulfilled", id_operator: 20, operator_name: "Carlos" }),
    );
    accumulateIntervention(
      acc,
      taskApi(100, { type: "preventive", criticality_level: "high", equipment_name: "Bomba" }),
      interventionReport(102, { result: "fulfilled", id_operator: 21, operator_name: "Diana" }),
    );
    const section = buildLineSection(acc, {
      lineName: "Línea 1",
      reinspectionCountByLineOperator: new Map([["Línea 1|20", 2]]),
      operatorShiftMap: new Map([["20", "morning"]]),
      globalOperatorShift: new Map([
        ["20", "night"],
        ["21", "morning"],
      ]),
      shiftCounts: { morning: 2, afternoon: 0, night: 0 },
    })!;
    expect(section).not.toBeNull();
    expect(section.lineId).toBe("Línea 1");
    expect(section.total).toBe(3);
    expect(section.completed).toBe(2);
    expect(section.rate).toBe(66.7);
    expect(section.correlation).toEqual({
      interventions: 3,
      coefficient: 1,
      interpretation: "fuerte positiva",
    });
    expect(section.bullets).toEqual([
      { criticality: "high", total: 2, completed: 2, rate: 100 },
      { criticality: "medium", total: 0, completed: 0, rate: 0 },
      { criticality: "low", total: 1, completed: 0, rate: 0 },
    ]);
    expect(section.taskTypes).toEqual([
      { type: "preventive", total: 2, completed: 2, rate: 100 },
      { type: "corrective", total: 1, completed: 0, rate: 0 },
    ]);
    expect(section.tasks.map((task) => task.taskId)).toEqual(["101", "100"]);
    expect(section.tasks[0]).toMatchObject({
      title: "Tarea 101",
      lineName: "Línea 1",
      system: "Motor",
      assigned: 1,
      completed: 0,
      nonCompliance: 100,
    });
    expect(section.tasks[1]?.nonCompliance).toBe(0);
    expect(section.gaps).toEqual([
      {
        operatorId: "Línea 1|Carlos",
        operatorName: "Carlos",
        shiftName: "Mañana",
        operatorRate: 50,
        shiftAverage: 66.7,
        gap: 16.7,
        reinspections: 2,
        shiftOperators: 2,
      },
    ]);
  });

  it("calcula correlación negativa, nula por varianza cero y sin intervenciones", () => {
    const negative = createLineAccumulator();
    accumulateIntervention(
      negative,
      taskApi(1, { criticality_level: "high" }),
      interventionReport(1, { result: "unfulfilled" }),
    );
    accumulateIntervention(
      negative,
      taskApi(2, { criticality_level: "low" }),
      interventionReport(2, { result: "fulfilled" }),
    );
    const negativeSection = buildLineSection(negative, {
      lineName: "L",
      reinspectionCountByLineOperator: new Map(),
      operatorShiftMap: new Map(),
      globalOperatorShift: new Map(),
    })!;
    expect(negativeSection.correlation).toEqual({
      interventions: 2,
      coefficient: -1,
      interpretation: "fuerte negativa",
    });
    expect(negativeSection.gaps).toEqual([]);

    const zeroVariance = createLineAccumulator();
    accumulateIntervention(
      zeroVariance,
      taskApi(1, { criticality_level: "low" }),
      interventionReport(1, { result: "fulfilled" }),
    );
    accumulateIntervention(
      zeroVariance,
      taskApi(2, { criticality_level: "low" }),
      interventionReport(2, { result: "unfulfilled" }),
    );
    const zeroSection = buildLineSection(zeroVariance, {
      lineName: "L",
      reinspectionCountByLineOperator: new Map(),
      operatorShiftMap: new Map(),
      globalOperatorShift: new Map(),
    })!;
    expect(zeroSection.correlation).toEqual({
      interventions: 2,
      coefficient: null,
      interpretation: "datos insuficientes",
    });

    const empty = buildLineSection(createLineAccumulator(), {
      lineName: "Vacía",
      reinspectionCountByLineOperator: new Map(),
      operatorShiftMap: new Map(),
      globalOperatorShift: new Map(),
    });
    expect(empty).toBeNull();
  });

  it("ordena tareas por incumplimiento y limita a 10; resuelve turno desconocido como guion", () => {
    const acc = createLineAccumulator();
    for (let index = 1; index <= 12; index += 1) {
      accumulateIntervention(
        acc,
        taskApi(index, { criticality_level: index % 2 === 0 ? "high" : "low" }),
        interventionReport(index, {
          result: index <= 6 ? "unfulfilled" : "fulfilled",
          id_operator: 20,
          operator_name: "Carlos",
        }),
      );
    }
    const section = buildLineSection(acc, {
      lineName: "Línea X",
      reinspectionCountByLineOperator: new Map([["Línea X|20", 1]]),
      operatorShiftMap: new Map(),
      globalOperatorShift: new Map(),
    })!;
    expect(section.tasks).toHaveLength(10);
    // Tareas 1..6 con incumplimiento 100, luego 7..12 con 0
    expect(section.tasks.slice(0, 6).map((task) => task.taskId)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
    ]);
    expect(section.tasks[6]?.nonCompliance).toBe(0);
    expect(section.gaps[0]).toMatchObject({
      shiftName: "—",
      shiftAverage: 0,
      shiftOperators: null,
    });
  });

  it("prioriza el turno por línea sobre el turno global", () => {
    const acc = createLineAccumulator();
    accumulateIntervention(
      acc,
      taskApi(1),
      interventionReport(1, { id_operator: 20, operator_name: "Carlos" }),
    );
    const section = buildLineSection(acc, {
      lineName: "Línea 1",
      reinspectionCountByLineOperator: new Map([["Línea 1|20", 1]]),
      operatorShiftMap: new Map([["20", "afternoon"]]),
      globalOperatorShift: new Map([["20", "night"]]),
      shiftCounts: { morning: 0, afternoon: 1, night: 5 },
    })!;
    expect(section.gaps[0]).toMatchObject({
      shiftName: "Tarde",
      shiftOperators: 1,
    });
  });
});

describe("getGeneratedPlansReport", () => {
  const filter: ReportFilter = { days: 30 };

  it("devuelve reporte vacío sin consultar reportes si no hay líneas", async () => {
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => []),
    });
    const report = await getGeneratedPlansReport(gateway, filter);
    expect(report).toEqual({
      rows: [],
      chart: [],
      summary: { plans: 0, tasks: 0, lines: 0 },
    });
    expect(gateway.fetchReport).not.toHaveBeenCalled();
  });

  it("combina planes por línea, comparación, período y ordena por fecha descendente", async () => {
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [
        { id: "1", name: "Línea 1" },
        { id: "2", name: "Línea 2" },
      ]),
    });
    gateway.fetchReport.mockImplementation(async (kind, query) => {
      if (kind === "line-plans") {
        if (query.id_line === "1") {
          return backendReport({
            plans: [
              {
                id_plan: 7,
                creation_date: daysAgo(5),
                creator: "Laura",
                status: "approved",
                criticality_level: "alta",
                preventive_percentage: 50,
                corrective_percentage: 30,
                predictive_percentage: 20,
                system_coverage: 5,
                total_task_count: 4,
              },
              {
                id_plan: 8,
                creation_date: daysAgo(60),
                creator: "Viejo",
                status: "rejected",
                criticality_level: "low",
                preventive_percentage: 100,
                corrective_percentage: 0,
                predictive_percentage: 0,
                system_coverage: 1,
                total_task_count: 1,
              },
            ],
          });
        }
        return backendReport({
          plans: [
            {
              id_plan: 9,
              creation_date: daysAgo(2),
              creator: "",
              status: "in_execution",
              criticality_level: "medium",
              preventive_percentage: "40",
              corrective_percentage: "40",
              predictive_percentage: "20",
              system_coverage: "4",
              total_task_count: "6",
            },
          ],
        });
      }
      return backendReport({
        plans: [
          { id_plan: "7", balanced: "true" },
          { id_plan: 9, balanced: false },
        ],
        systems: [
          { id_plan: "7", system: "Bomba" },
          { id_plan: "7", system: "Bomba" },
          { id_plan: "7", system: "" },
          { id_plan: "9", system: "Motor" },
        ],
      });
    });

    const report = await getGeneratedPlansReport(gateway, filter);
    expect(gateway.resolveLines).toHaveBeenCalledWith(undefined);
    expect(gateway.fetchReport).toHaveBeenCalledWith("line-plans", { id_line: "1" });
    expect(gateway.fetchReport).toHaveBeenCalledWith("line-plans", { id_line: "2" });
    expect(gateway.fetchReport).toHaveBeenCalledWith("lines-comparison", {});
    expect(report.rows.map((row) => row.id)).toEqual(["9", "7"]);
    expect(report.rows[0]).toMatchObject({
      id: "9",
      code: "PM-2026-009",
      lineName: "Línea 2",
      createdByName: "—",
      status: "en-ejecucion",
      criticality: "medium",
      preventiveShare: 40,
      systemCoverage: 4,
      totalTasks: 6,
      tasksCount: 6,
      balance: false,
      systems: ["Motor"],
    });
    expect(report.rows[1]).toMatchObject({
      id: "7",
      code: "PM-2026-007",
      lineName: "Línea 1",
      createdByName: "Laura",
      status: "aprobado",
      criticality: "high",
      balance: true,
      systems: ["Bomba"],
    });
    expect(report.chart).toEqual([
      { label: "Línea 2", value: 1 },
      { label: "Línea 1", value: 1 },
    ]);
    expect(report.summary).toEqual({ plans: 2, tasks: 10, lines: 2 });
  });

  it("tolera fallo del reporte de comparación y consulta con lineId filtrado", async () => {
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
    });
    gateway.fetchReport.mockImplementation(async (kind) => {
      if (kind === "lines-comparison") throw new Error("sin comparación");
      return backendReport({
        plans: [
          {
            id_plan: 7,
            creation_date: daysAgo(1),
            status: "validated",
            criticality_level: "low",
            total_task_count: 2,
          },
        ],
      });
    });
    const report = await getGeneratedPlansReport(gateway, {
      days: 30,
      lineId: "1",
    });
    expect(gateway.resolveLines).toHaveBeenCalledWith("1");
    expect(gateway.fetchReport).toHaveBeenCalledWith("lines-comparison", {
      id_line: "1",
    });
    expect(report.rows[0]).toMatchObject({
      balance: null,
      systems: [],
      createdByName: "—",
    });
  });
});

describe("getValidatedPlansReport", () => {
  it("calcula validaciones desde el detalle de planes accesibles y filtra por línea y período", async () => {
    const summaries = [
      summaryApi(7, { id_line: 1 }),
      summaryApi(8, { id_line: 1 }),
      summaryApi(9, { id_line: 2 }),
    ];
    const details = new Map<string, ReportPlanDetailAPI>([
      [
        "7",
        detailApi(7, [], {
          validations: [
            {
              id_validation: 1,
              validation_date: daysAgo(10),
              observations: "OK",
              id_technician: 10,
              technician_name: "Técnico 1",
            },
            {
              id_validation: 2,
              validation_date: daysAgo(2),
              observations: "Revisado",
              id_technician: 11,
              technician_name: "Técnico 2",
            },
          ],
        }),
      ],
      [
        "8",
        detailApi(8, [], {
          validations: [
            {
              id_validation: 3,
              validation_date: daysAgo(100),
              observations: "Viejo",
              id_technician: 10,
              technician_name: "Técnico 1",
            },
          ],
        }),
      ],
      [
        "9",
        detailApi(9, [], {
          validations: [
            {
              id_validation: 4,
              validation_date: daysAgo(5),
              observations: null,
              id_technician: 12,
              technician_name: "",
            },
          ],
        }),
      ],
    ]);
    const loadPlanDetails = vi.fn(async () => details);
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [
        { id: "1", name: "Línea 1" },
        { id: "2", name: "Línea 2" },
      ]),
      loadAllPlanSummaries: vi.fn(async () => summaries),
      loadPlanDetails,
    });

    const report = await getValidatedPlansReport(gateway, {
      days: 30,
      lineId: "1",
    });
    expect(loadPlanDetails).toHaveBeenCalledWith(["7", "8"]);
    expect(report.rows).toHaveLength(2);
    expect(report.rows.map((row) => row.reviewerName)).toEqual([
      "Técnico 2",
      "Técnico 1",
    ]);
    expect(report.rows[1]).toMatchObject({
      planId: "7",
      planCode: "PM-2026-007",
      planStatus: "aprobado",
      planCreatedByName: "Laura",
      planCriticality: "medium",
      lineName: "Línea 1",
      reviewerId: "10",
      observations: "OK",
    });
    expect(report.chart).toEqual([
      { label: "Técnico 2", value: 1 },
      { label: "Técnico 1", value: 1 },
    ]);
    expect(report.summary).toEqual({
      validated: 2,
      reviewers: 2,
      latest: new Date(daysAgo(2)),
    });
  });

  it("acota las líneas con filter.lineIds y usa planes asignados del operario si /plans falla", async () => {
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "2", name: "Línea 2" }]),
      loadAllPlanSummaries: vi.fn(async () => [summaryApi(9, { id_line: 2 })]),
      loadPlanDetails: vi.fn(
        async () =>
          new Map<string, ReportPlanDetailAPI>([
            [
              "9",
              detailApi(9, [], {
                validations: [
                  {
                    id_validation: 4,
                    validation_date: daysAgo(5),
                    observations: null,
                    id_technician: 12,
                    technician_name: "",
                  },
                ],
              }),
            ],
          ]),
      ),
    });
    const scoped = await getValidatedPlansReport(gateway, {
      days: 30,
      lineIds: ["2"],
    });
    expect(gateway.resolveLines).toHaveBeenCalledWith(undefined, ["2"]);
    expect(scoped.rows).toHaveLength(1);
    expect(scoped.rows[0]).toMatchObject({
      planId: "9",
      lineName: "Línea 2",
      reviewerId: "12",
      reviewerName: "Técnico #12",
      observations: "",
    });

    const operatorGateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
      loadAllPlanSummaries: vi.fn(async () => {
        throw new Error("sin acceso a planes");
      }),
      loadOperatorPlanSummaries: vi.fn(async () => [
        summaryApi(500, {
          id_line: 1,
          creation_date: "",
          status: "",
          criticality_level: "",
          creator_name: "",
        }),
      ]),
      loadPlanDetails: vi.fn(
        async () =>
          new Map<string, ReportPlanDetailAPI>([
            [
              "500",
              detailApi(500, [], {
                validations: [
                  {
                    id_validation: 9,
                    validation_date: daysAgo(1),
                    observations: null,
                    id_technician: 3,
                    technician_name: "",
                  },
                ],
              }),
            ],
          ]),
      ),
    });
    const report = await getValidatedPlansReport(operatorGateway, {
      days: 30,
      lineIds: ["1"],
    });
    expect(report.rows[0]).toMatchObject({
      planId: "500",
      planCode: "Plan #500",
      planStatus: "borrador",
      planCreatedAt: null,
      planCreatedByName: "-",
      planCriticality: null,
      lineName: "Línea 1",
      reviewerName: "Técnico #3",
      observations: "",
    });
  });

  it("devuelve reporte vacío si no hay líneas visibles", async () => {
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => []),
    });
    const empty = await getValidatedPlansReport(gateway, { days: 30 });
    expect(empty.rows).toEqual([]);
    expect(empty.summary).toEqual({ validated: 0, reviewers: 0, latest: null });
    expect(gateway.loadAllPlanSummaries).not.toHaveBeenCalled();
  });
});

describe("getMostExecutedTasksReport", () => {
  it("devuelve reporte vacío si no hay líneas visibles", async () => {
    const gateway = fakeGateway({ resolveLines: vi.fn(async () => []) });
    const report = await getMostExecutedTasksReport(gateway, { days: 30 });
    expect(report.summary).toEqual({ tasks: 0, executions: 0, systems: 0 });
    expect(report.rows).toEqual([]);
    expect(report.equipment).toEqual([]);
    expect(report.chart.map((item) => item.label)).toEqual([
      "Alta",
      "Media",
      "Baja",
    ]);
    expect(gateway.loadAllPlanSummaries).not.toHaveBeenCalled();
  });

  it("agrega ejecuciones dentro del período, cumplimiento, equipos y códigos de plan", async () => {
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
      loadAllPlanSummaries: vi.fn(async () => [
        summaryApi(1, { status: "approved" }),
        summaryApi(2, { status: "rejected" }),
        summaryApi(3, { status: "approved", id_line: 2 }),
      ]),
      loadPlanDetails: vi.fn(
        async () =>
          new Map([
            [
              "1",
              detailApi(1, [
                taskApi(100, { criticality_level: "high", equipment_name: "Bomba" }),
                taskApi(101, {
                  description: "",
                  type: "corrective",
                  criticality_level: "medium",
                  equipment_name: "",
                  creator_name: "",
                }),
              ]),
            ],
            [
              "2",
              detailApi(2, [
                taskApi(200, { criticality_level: "low", equipment_name: "Motor" }),
              ]),
            ],
          ]),
      ),
      loadPlanInterventions: vi.fn(
        async () =>
          new Map([
            [
              "1",
              [
                interventionReport(100, { occurred_at: daysAgo(2), result: "fulfilled" }),
                interventionReport(100, { id_intervention: 2, occurred_at: daysAgo(1), result: "partial" }),
                interventionReport(101, { id_intervention: 3, occurred_at: daysAgo(3), result: "unfulfilled" }),
                interventionReport(100, { id_intervention: 4, occurred_at: daysAgo(60), result: "fulfilled" }),
                interventionReport(100, { id_intervention: 5, occurred_at: "fecha-mala", result: "fulfilled" }),
                interventionReport(999, { id_intervention: 6, occurred_at: daysAgo(1), result: "fulfilled" }),
              ],
            ],
          ]),
      ),
    });
    const mapToLoaded = (api: ReportPlanSummaryAPI) =>
      loadedPlan(api.id_plan, {
        status: api.status,
        lineName: api.id_line === 1 ? "Línea 1" : "Línea 2",
        code: `PM-2026-${String(api.id_plan).padStart(3, "0")}`,
      });
    gateway.toLoadedPlan.mockImplementation(mapToLoaded);

    const report = await getMostExecutedTasksReport(gateway, { days: 30 });
    expect(gateway.loadPlanDetails).toHaveBeenCalledWith(["1", "2"]);
    expect(gateway.loadPlanInterventions).toHaveBeenCalledWith(["1"]);
    expect(report.rows).toHaveLength(2);
    const [first, second] = report.rows;
    expect(first).toMatchObject({
      taskId: "100",
      title: "Tarea 100",
      executions: 2,
      fulfilled: 1,
      complianceRate: 50,
      criticality: "high",
      lineName: "Línea 1",
      planCodes: ["PM-2026-001"],
    });
    expect(first?.lastExecutedAt).toEqual(new Date(daysAgo(1)));
    expect(second).toMatchObject({
      taskId: "101",
      title: "Sin descripción",
      equipmentName: "—",
      creatorName: "—",
      executions: 1,
      fulfilled: 0,
      complianceRate: 0,
    });
    expect(report.equipment).toEqual([
      {
        name: "Bomba",
        lineName: "Línea 1",
        counts: { high: 2, medium: 0, low: 0 },
      },
      {
        name: "—",
        lineName: "Línea 1",
        counts: { high: 0, medium: 1, low: 0 },
      },
    ]);
    expect(report.chart).toEqual([
      { label: "Alta", value: 2 },
      { label: "Media", value: 1 },
      { label: "Baja", value: 0 },
    ]);
    expect(report.summary).toEqual({ tasks: 2, executions: 3, systems: 2 });
  });

  it("limita a 100 tareas por línea", async () => {
    const tasks = Array.from({ length: 105 }, (_, index) =>
      taskApi(index + 1, { equipment_name: "Bomba" }),
    );
    const interventions = tasks.map((task, index) =>
      interventionReport(task.id_task, {
        id_intervention: index + 1,
        occurred_at: daysAgo(1),
        result: "fulfilled",
      }),
    );
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
      loadAllPlanSummaries: vi.fn(async () => [summaryApi(1)]),
      loadPlanDetails: vi.fn(async () => new Map([["1", detailApi(1, tasks)]])),
      loadPlanInterventions: vi.fn(
        async () => new Map([["1", interventions]]),
      ),
    });
    gateway.toLoadedPlan.mockImplementation((api: ReportPlanSummaryAPI) =>
      loadedPlan(api.id_plan),
    );
    const report = await getMostExecutedTasksReport(gateway, { days: 30 });
    expect(report.rows).toHaveLength(100);
    expect(report.summary.executions).toBe(100);
  });
});

describe("getOperatorSeverityReport", () => {
  it("devuelve vacío sin líneas, sin planes o sin detalles", async () => {
    const noLines = fakeGateway({ resolveLines: vi.fn(async () => []) });
    const empty1 = await getOperatorSeverityReport(noLines, { days: 30 });
    expect(empty1.rows).toEqual([]);
    expect(empty1.severityGroups).toHaveLength(3);
    expect(empty1.summary).toEqual({ operators: 0, assigned: 0, completed: 0 });

    const noPlans = fakeGateway({
      loadAllPlanSummaries: vi.fn(async () => []),
    });
    expect((await getOperatorSeverityReport(noPlans, { days: 30 })).rows).toEqual([]);

    const noDetails = fakeGateway({
      loadAllPlanSummaries: vi.fn(async () => [summaryApi(1)]),
      loadPlanDetails: vi.fn(async () => new Map()),
    });
    noDetails.toLoadedPlan.mockImplementation((api: ReportPlanSummaryAPI) =>
      loadedPlan(api.id_plan),
    );
    expect((await getOperatorSeverityReport(noDetails, { days: 30 })).rows).toEqual([]);
  });

  it("agrupa por plan, operario y criticidad e incluye asignados sin intervenciones", async () => {
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
      loadAllPlanSummaries: vi.fn(async () => [
        summaryApi(1, { status: "approved" }),
        summaryApi(2, { status: "rejected" }),
      ]),
      loadPlanDetails: vi.fn(
        async () =>
          new Map([
            [
              "1",
              detailApi(1, [
                taskApi(100, { criticality_level: "high" }),
                taskApi(101, { criticality_level: "medium" }),
              ]),
            ],
          ]),
      ),
      loadPlanInterventions: vi.fn(
        async () =>
          new Map([
            [
              "1",
              [
                interventionReport(100, { id_task: 100, id_operator: 20, operator_name: "Carlos", result: "fulfilled", occurred_at: daysAgo(1) }),
                interventionReport(101, { id_task: 100, id_operator: 20, operator_name: "Carlos", result: "partial", occurred_at: daysAgo(2) }),
                interventionReport(102, { id_task: 101, id_operator: 21, operator_name: "Diana", result: "unfulfilled", occurred_at: daysAgo(3) }),
                interventionReport(103, { id_task: 999, id_operator: 22, operator_name: "Ignorado", result: "fulfilled", occurred_at: daysAgo(1) }),
                interventionReport(104, { id_task: 100, id_operator: 20, operator_name: "Carlos", result: "fulfilled", occurred_at: daysAgo(100) }),
              ],
            ],
          ]),
      ),
      loadPlanAssignments: vi.fn(async () => [
        { id_operator: 20, operator_name: "Carlos", assignment_date: daysAgo(5), id_plan: 1 },
        { id_operator: 21, operator_name: "Diana", assignment_date: daysAgo(5), id_plan: 1 },
        { id_operator: 23, operator_name: "Elena", assignment_date: daysAgo(5), id_plan: 1 },
      ]),
    });
    gateway.toLoadedPlan.mockImplementation((api: ReportPlanSummaryAPI) =>
      loadedPlan(api.id_plan, { status: api.status }),
    );
    const report = await getOperatorSeverityReport(gateway, { days: 30 });
    expect(report.rows.map((row) => `${row.operatorName}:${row.criticality}`)).toEqual([
      "Carlos:high",
      "Elena:high",
      "Diana:medium",
      "Elena:medium",
    ]);
    const carlos = report.rows.find((row) => row.operatorName === "Carlos")!;
    expect(carlos).toMatchObject({
      planCode: "PM-2026-001",
      tasks: 2,
      completed: 1,
      compliance: 50,
      taskCompliance: 50,
    });
    const elena = report.rows.find(
      (row) => row.operatorName === "Elena" && row.criticality === "high",
    )!;
    expect(elena).toMatchObject({
      tasks: 0,
      completed: 0,
      compliance: 0,
      taskCompliance: 0,
    });
    expect(report.severityGroups).toEqual([
      {
        criticality: "high",
        operators: [
          { name: "Carlos", assigned: 2, completed: 1, rate: 50 },
          { name: "Elena", assigned: 0, completed: 0, rate: 0 },
        ],
      },
      {
        criticality: "medium",
        operators: [
          { name: "Diana", assigned: 1, completed: 0, rate: 0 },
          { name: "Elena", assigned: 0, completed: 0, rate: 0 },
        ],
      },
      { criticality: "low", operators: [] },
    ]);
    expect(report.summary).toEqual({
      operators: 3,
      assigned: 3,
      completed: 1,
    });
  });
});

describe("getPlanPerformanceReport", () => {
  it("combina comparación y detalles, aplica período y usa respaldo sin detalle", async () => {
    const gateway = fakeGateway();
    gateway.fetchReport.mockResolvedValue(
      backendReport({
        plans: [
          {
            id_plan: 7,
            status: "approved",
            line: "Línea 1",
            low: 1,
            medium: 1,
            high: 2,
            reasons: "Cobertura baja; Mezcla desbalanceada ; ",
            systems_covered: "3",
            system_coverage: "5",
            preventive_real: 50,
            corrective_real: 30,
            predictive_real: 20,
          },
          {
            id_plan: 8,
            status: "validated",
            line: "Línea 1",
            low: 0,
            medium: 0,
            high: 0,
          },
          {
            id_plan: 9,
            status: "in_execution",
            line: "Línea 2",
            low: 2,
            medium: 0,
            high: 1,
            reasons: "",
            systems_covered: 1,
            system_coverage: 4,
            preventive_real: 10,
            corrective_real: 60,
            predictive_real: 30,
          },
          {
            id_plan: 10,
            status: "approved",
            line: "Línea 3",
            low: 1,
            medium: 0,
            high: 0,
          },
        ],
        systems: [
          { id_plan: 7, system: "Bomba", tasks: 3 },
          { id_plan: 7, system: "Bomba", tasks: 2 },
          { id_plan: 9, system: "Compresor", tasks: 4 },
        ],
      }),
    );
    gateway.loadPlanDetails.mockResolvedValue(
      new Map([
        [
          "7",
          {
            ...detailApi(7, [
              taskApi(1, { criticality_level: "high", equipment_name: "Bomba" }),
              taskApi(2, { criticality_level: "medium", equipment_name: "Bomba" }),
              taskApi(3, { criticality_level: "high", equipment_name: "Motor" }),
              taskApi(4, { criticality_level: "low", equipment_name: "Motor" }),
            ]),
            creation_date: daysAgo(5),
            creator_name: "Laura",
          },
        ],
        [
          "8",
          { ...detailApi(8, []), creation_date: daysAgo(5) },
        ],
        [
          "10",
          { ...detailApi(10, []), creation_date: daysAgo(100) },
        ],
      ]),
    );
    const report = await getPlanPerformanceReport(gateway, { days: 30 });
    expect(gateway.fetchReport).toHaveBeenCalledWith("lines-comparison", {});
    expect(gateway.loadPlanDetails).toHaveBeenCalledWith([
      "7",
      "8",
      "9",
      "10",
    ]);
    expect(report.plans.map((plan) => plan.id)).toEqual(["7", "9"]);
    const plan7 = report.plans[0]!;
    expect(plan7).toMatchObject({
      code: "PM-2026-007",
      name: null,
      lineName: "Línea 1",
      status: "aprobado",
      createdByName: "Laura",
      reasons: ["Cobertura baja", "Mezcla desbalanceada"],
      systemsCovered: 3,
      systemsCoverageRequested: 5,
      total: 4,
      mix: [
        { type: "preventive", value: 50 },
        { type: "corrective", value: 30 },
        { type: "predictive", value: 20 },
      ],
    });
    expect(plan7.systems).toEqual([
      { name: "Bomba", counts: { high: 1, medium: 1, low: 0 } },
      { name: "Motor", counts: { high: 1, medium: 0, low: 1 } },
    ]);
    expect(plan7.systemShare).toEqual([
      { name: "Bomba", value: 2 },
      { name: "Motor", value: 2 },
    ]);
    const plan9 = report.plans[1]!;
    expect(plan9).toMatchObject({
      code: "Plan #9",
      lineName: "Línea 2",
      status: "en-ejecucion",
      createdAt: null,
      createdByName: null,
      systemsCovered: 1,
      systemsCoverageRequested: 4,
      total: 3,
    });
    expect(plan9.systems).toEqual([{ name: "Compresor", counts: null }]);
    expect(report.rows).toEqual([
      {
        planId: "7",
        planCode: "PM-2026-007",
        lineName: "Línea 1",
        systemName: "Bomba",
        tasks: 2,
        counts: { high: 1, medium: 1, low: 0 },
      },
      {
        planId: "7",
        planCode: "PM-2026-007",
        lineName: "Línea 1",
        systemName: "Motor",
        tasks: 2,
        counts: { high: 1, medium: 0, low: 1 },
      },
      {
        planId: "9",
        planCode: "Plan #9",
        lineName: "Línea 2",
        systemName: "Compresor",
        tasks: 4,
        counts: null,
      },
    ]);
    expect(report.summary).toEqual({ plans: 2, tasks: 7, systems: 3 });
  });

  it("pasa el filtro de línea al reporte de comparación", async () => {
    const gateway = fakeGateway();
    gateway.fetchReport.mockResolvedValue(backendReport({ plans: [] }));
    const report = await getPlanPerformanceReport(gateway, {
      days: 90,
      lineId: "2",
    });
    expect(gateway.fetchReport).toHaveBeenCalledWith("lines-comparison", {
      id_line: "2",
    });
    expect(report).toEqual({
      plans: [],
      rows: [],
      summary: { plans: 0, tasks: 0, systems: 0 },
    });
  });
});

describe("getCriticalityReinspectionReport", () => {
  it("calcula secciones por línea, correlación, tareas y brechas de reinspección", async () => {
    const summary = {
      ...summaryApi(1, { status: "approved" }),
    };
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
      loadAllPlanSummaries: vi.fn(async () => [summary]),
      loadPlanDetails: vi.fn(
        async () =>
          new Map([
            [
              "1",
              detailApi(1, [
                taskApi(100, { type: "preventive", criticality_level: "high" }),
                taskApi(101, { type: "corrective", criticality_level: "low" }),
              ]),
            ],
          ]),
      ),
      loadPlanInterventions: vi.fn(
        async () =>
          new Map([
            [
              "1",
              [
                interventionReport(100, { occurred_at: daysAgo(2), id_operator: 20, operator_name: "Carlos", result: "fulfilled" }),
                interventionReport(101, { occurred_at: daysAgo(1), id_operator: 20, operator_name: "Carlos", result: "unfulfilled" }),
                interventionReport(100, { id_intervention: 102, occurred_at: daysAgo(3), id_operator: 21, operator_name: "Diana", result: "fulfilled" }),
                interventionReport(103, { occurred_at: daysAgo(100), id_operator: 20, operator_name: "Carlos", result: "fulfilled" }),
                interventionReport(104, { occurred_at: "mala", id_operator: 20, operator_name: "Carlos", result: "fulfilled" }),
                interventionReport(999, { occurred_at: daysAgo(1), id_operator: 20, operator_name: "Carlos", result: "fulfilled" }),
              ],
            ],
          ]),
      ),
      loadLineOperators: vi.fn(async () => [
        {
          id_operator: 20,
          id_user: 100,
          name: "Carlos",
          shift: "morning",
          is_active: true,
        },
        {
          id_operator: 21,
          id_user: 101,
          name: "Diana",
          shift: "morning",
          is_active: true,
        },
        {
          id_operator: 22,
          id_user: 102,
          name: "Sin turno",
          shift: "otro",
          is_active: true,
        },
      ]),
      loadAllReinspections: vi.fn(async () => [
        { id_reinspection: 1, request_date: daysAgo(1), id_plan: 1, id_task: 100, id_operator: 20, operator_name: "Carlos" },
        { id_reinspection: 2, request_date: daysAgo(2), id_plan: 1, id_task: 101, id_operator: 20, operator_name: "Carlos" },
        { id_reinspection: 3, request_date: daysAgo(100), id_plan: 1, id_task: 100, id_operator: 20, operator_name: "Carlos" },
        { id_reinspection: 4, request_date: daysAgo(1), id_plan: 99, id_task: 100, id_operator: 20, operator_name: "Carlos" },
        { id_reinspection: 5, request_date: "mala", id_plan: 1, id_task: 100, id_operator: 20, operator_name: "Carlos" },
      ] as ReportReinspectionAPI[]),
      loadOperatorShifts: vi.fn(async () => new Map([["20", "night" as const]])),
    });
    gateway.toLoadedPlan.mockImplementation((api: ReportPlanSummaryAPI) =>
      loadedPlan(api.id_plan, {
        status: api.status,
        lineName: "Línea 1",
        code: "PM-2026-001",
      }),
    );
    const report = await getCriticalityReinspectionReport(gateway, { days: 30 });
    expect(report.lines).toHaveLength(1);
    const line = report.lines[0]!;
    expect(line).toMatchObject({
      lineId: "Línea 1",
      lineName: "Línea 1",
      total: 3,
      completed: 2,
      rate: 66.7,
      correlation: {
        interventions: 3,
        coefficient: 1,
        interpretation: "fuerte positiva",
      },
    });
    expect(line.bullets[0]).toEqual({
      criticality: "high",
      total: 2,
      completed: 2,
      rate: 100,
    });
    expect(line.tasks.map((task) => task.taskId)).toEqual(["101", "100"]);
    expect(line.gaps).toEqual([
      {
        operatorId: "Línea 1|Carlos",
        operatorName: "Carlos",
        shiftName: "Mañana",
        operatorRate: 50,
        shiftAverage: 66.7,
        gap: 16.7,
        reinspections: 2,
        shiftOperators: 2,
      },
    ]);
    expect(report.summary).toEqual({
      lines: 1,
      interventions: 3,
      reinspections: 2,
    });
  });

  it("devuelve reporte vacío sin líneas", async () => {
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => []),
      loadAllPlanSummaries: vi.fn(async () => []),
    });
    const report = await getCriticalityReinspectionReport(gateway, { days: 30 });
    expect(report).toEqual({
      lines: [],
      summary: { lines: 0, interventions: 0, reinspections: 0 },
    });
  });
});

describe("reportes para roles sin acceso a /plans (operario)", () => {
  it("getMostExecutedTasksReport usa top-tasks por línea si loadAllPlanSummaries falla", async () => {
    const fetchReport = vi.fn(
      async (kind: BackendReportKind, query: BackendReportQuery) => {
        expect(kind).toBe("top-tasks");
        expect(query).toEqual({ id_line: "1", limit: 100 });
        return backendReport({
          tasks: [
            {
              id_task: 100,
              description: "Revisar",
              type: "preventive",
              criticality_level: "high",
              system: "Bomba",
              executions: 4,
              fulfilled: 2,
              compliance_rate: 50,
            },
          ],
        });
      },
    );
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
      loadAllPlanSummaries: vi.fn(async () => {
        throw new Error("403");
      }),
      fetchReport,
    });
    const report = await getMostExecutedTasksReport(gateway, {
      days: 30,
      lineIds: ["1"],
    });
    expect(gateway.resolveLines).toHaveBeenCalledWith(undefined, ["1"]);
    expect(report.rows[0]).toMatchObject({
      taskId: "100",
      title: "Revisar",
      lineName: "Línea 1",
      executions: 4,
      fulfilled: 2,
      complianceRate: 50,
      planCodes: [],
      lastExecutedAt: null,
      creatorName: "-",
    });
    expect(report.summary).toEqual({ tasks: 1, executions: 4, systems: 1 });
  });

  it("getOperatorSeverityReport usa los planes asignados y operator-performance si /plans falla", async () => {
    const fetchReport = vi.fn(
      async (kind: BackendReportKind, query: BackendReportQuery) => {
        expect(kind).toBe("operator-performance");
        expect(query).toEqual({ id_plan: "7" });
        return backendReport({
          operators: [
            {
              operator: "Carlos",
              criticality_level: "high",
              interventions: 2,
              fulfilled: 1,
              compliance_rate: 50,
            },
          ],
        });
      },
    );
    const gateway = fakeGateway({
      resolveLines: vi.fn(async () => [{ id: "1", name: "Línea 1" }]),
      loadAllPlanSummaries: vi.fn(async () => {
        throw new Error("403");
      }),
      loadOperatorPlanSummaries: vi.fn(async () => [summaryApi(7)]),
      fetchReport,
    });
    const report = await getOperatorSeverityReport(gateway, {
      days: 30,
      lineIds: ["1"],
    });
    expect(report.rows[0]).toMatchObject({
      planId: "7",
      planCode: "PM-2026-007",
      operatorName: "Carlos",
      criticality: "high",
      tasks: 2,
      completed: 1,
      compliance: 50,
      taskCompliance: null,
    });
    expect(report.summary).toEqual({ operators: 1, assigned: 2, completed: 1 });
  });

  it("getCriticalityReinspectionReport usa los reportes JSON del backend con lineIds", async () => {
    const fetchReport = vi.fn(
      async (kind: BackendReportKind, query: BackendReportQuery) => {
        expect(query).toEqual({});
        if (kind === "criticality-performance") {
          return backendReport({
            by_criticality: [
              {
                line: "Línea 1",
                criticality_level: "high",
                interventions: 4,
                fulfilled: 3,
                compliance_rate: 75,
              },
            ],
            correlation: [
              {
                line: "Línea 1",
                interventions: 4,
                coefficient: -0.5,
                interpretation: "moderada negativa",
              },
            ],
          });
        }
        if (kind === "top-non-compliance") {
          return backendReport({
            tasks: [
              {
                line: "Línea 1",
                id_task: 100,
                description: "Revisar",
                type: "preventive",
                criticality_level: "high",
                system: "Bomba",
                creator: "Laura",
                interventions: 4,
                non_fulfilled: 1,
                non_compliance_rate: 25,
              },
            ],
          });
        }
        if (kind === "reinspection-vs-shift") {
          return backendReport({
            operators: [
              {
                line: "Línea 1",
                operator: "Carlos",
                shift: "morning",
                reinspections: 1,
                interventions: 4,
                compliance_rate: 75,
                shift_compliance_rate: 80,
                difference: -5,
                verdict: "por debajo del turno",
              },
            ],
          });
        }
        throw new Error("reporte inesperado");
      },
    );
    const gateway = fakeGateway({ fetchReport });
    const report = await getCriticalityReinspectionReport(gateway, {
      days: 30,
      lineIds: ["1"],
    });
    expect(report.lines).toHaveLength(1);
    expect(report.lines[0]).toMatchObject({
      lineName: "Línea 1",
      total: 4,
      completed: 3,
      rate: 75,
      taskTypes: [],
    });
    expect(report.lines[0]!.correlation).toEqual({
      interventions: 4,
      coefficient: -0.5,
      interpretation: "moderada negativa",
    });
    expect(report.lines[0]!.tasks[0]).toMatchObject({
      taskId: "100",
      title: "Revisar",
      authorName: "Laura",
      assigned: 4,
      completed: 3,
      nonCompliance: 25,
    });
    expect(report.lines[0]!.gaps[0]).toMatchObject({
      operatorName: "Carlos",
      shiftName: "Mañana",
      operatorRate: 75,
      shiftAverage: 80,
      gap: 5,
      reinspections: 1,
      shiftOperators: null,
    });
    expect(report.summary).toEqual({
      lines: 1,
      interventions: 4,
      reinspections: 1,
    });
  });
});

describe("estrategias de exportación PDF", () => {
  it("pdfSortParams traduce claves conocidas y omite nulas o desconocidas", () => {
    const map = { a: "col_a", b: "col_b" };
    expect(pdfSortParams(null, map)).toEqual({});
    expect(pdfSortParams({ key: "x", direction: "asc" }, map)).toEqual({});
    expect(pdfSortParams({ key: "a", direction: "desc" }, map)).toEqual({
      sortBy: "col_a",
      order: "desc",
    });
  });

  it("generatedPlansPdfStrategy genera una petición por línea con orden", () => {
    expect(
      generatedPlansPdfStrategy.buildRequests({
        lineId: "",
        lineIds: [],
        sort: null,
      }),
    ).toEqual([]);
    const requests = generatedPlansPdfStrategy.buildRequests({
      lineId: "",
      lineIds: ["1", "2"],
      sort: { key: "createdAt", direction: "desc" },
    });
    expect(requests).toEqual([
      {
        kind: "line-plans",
        params: { id_line: "1" },
        sortBy: "creation_date",
        order: "desc",
      },
      {
        kind: "line-plans",
        params: { id_line: "2" },
        sortBy: "creation_date",
        order: "desc",
      },
    ]);
    const sortMap: Record<string, string> = {
      code: "id_plan",
      status: "status",
      criticality: "criticality_level",
      creator: "creator",
      createdAt: "creation_date",
      tasks: "total_task_count",
    };
    for (const [key, sortBy] of Object.entries(sortMap)) {
      expect(
        generatedPlansPdfStrategy.buildRequests({
          lineId: "",
          lineIds: ["1"],
          sort: { key, direction: "asc" },
        })[0],
      ).toMatchObject({ sortBy, order: "asc" });
    }
  });

  it("validatedPlansPdfStrategy genera una petición por revisor único", () => {
    const row = {
      planId: "7",
      planCode: "PM-2026-007",
      planStatus: "aprobado" as const,
      planCreatedAt: null,
      planCreatedByName: null,
      planCriticality: null,
      lineName: "Línea 1",
      reviewerId: "10",
      reviewerName: "Laura",
      reviewedAt: new Date(),
      observations: "",
    };
    expect(
      validatedPlansPdfStrategy.buildRequests({ rows: [], sort: null }),
    ).toEqual([]);
    const requests = validatedPlansPdfStrategy.buildRequests({
      rows: [row, { ...row, planId: "8" }, { ...row, reviewerId: "11" }],
      sort: { key: "date", direction: "desc" },
    });
    expect(requests).toEqual([
      {
        kind: "validated-plans",
        params: { id_technician: "10" },
        sortBy: "validation_date",
        order: "desc",
      },
      {
        kind: "validated-plans",
        params: { id_technician: "11" },
        sortBy: "validation_date",
        order: "desc",
      },
    ]);
    const sortMap: Record<string, string> = {
      plan: "id_plan",
      line: "line",
      date: "validation_date",
      observations: "observations",
      status: "status",
    };
    for (const [key, sortBy] of Object.entries(sortMap)) {
      expect(
        validatedPlansPdfStrategy.buildRequests({
          rows: [row],
          sort: { key, direction: "asc" },
        })[0],
      ).toMatchObject({ sortBy });
    }
  });

  it("mostExecutedTasksPdfStrategy genera peticiones top-tasks con límite 100", () => {
    const requests = mostExecutedTasksPdfStrategy.buildRequests({
      lineId: "",
      lineIds: ["1"],
      sort: { key: "executions", direction: "desc" },
    });
    expect(requests).toEqual([
      {
        kind: "top-tasks",
        params: { id_line: "1", limit: 100 },
        sortBy: "executions",
        order: "desc",
      },
    ]);
    const sortMap: Record<string, string> = {
      id: "id_task",
      title: "description",
      executions: "executions",
      fulfilled: "fulfilled",
      complianceRate: "compliance_rate",
      criticality: "criticality_level",
      type: "type",
      equipment: "system",
    };
    for (const [key, sortBy] of Object.entries(sortMap)) {
      expect(
        mostExecutedTasksPdfStrategy.buildRequests({
          lineId: "",
          lineIds: ["1"],
          sort: { key, direction: "asc" },
        })[0],
      ).toMatchObject({ sortBy });
    }
  });

  it("operatorPerformancePdfStrategy usa planes únicos del reporte", () => {
    expect(
      operatorPerformancePdfStrategy.buildRequests({
        report: undefined,
        sort: null,
      }),
    ).toEqual([]);
    const row = {
      planId: "7",
      planCode: "PM-2026-007",
      lineName: "Línea 1",
      operatorId: "20",
      operatorName: "Carlos",
      criticality: "high" as const,
      tasks: 1,
      completed: 1,
      compliance: 100,
      taskCompliance: 100,
    };
    const requests = operatorPerformancePdfStrategy.buildRequests({
      report: {
        rows: [row, { ...row, operatorId: "21" }, { ...row, planId: "8" }],
        severityGroups: [],
        summary: { operators: 2, assigned: 3, completed: 2 },
      },
      sort: { key: "operator", direction: "asc" },
    });
    expect(requests).toEqual([
      {
        kind: "operator-performance",
        params: { id_plan: "7" },
        sortBy: "operator",
        order: "asc",
      },
      {
        kind: "operator-performance",
        params: { id_plan: "8" },
        sortBy: "operator",
        order: "asc",
      },
    ]);
    const sortMap: Record<string, string> = {
      operator: "operator",
      criticality: "criticality_level",
      tasks: "interventions",
      completed: "fulfilled",
      compliance: "compliance_rate",
    };
    for (const [key, sortBy] of Object.entries(sortMap)) {
      expect(
        operatorPerformancePdfStrategy.buildRequests({
          report: {
            rows: [row],
            severityGroups: [],
            summary: { operators: 1, assigned: 1, completed: 1 },
          },
          sort: { key, direction: "asc" },
        })[0],
      ).toMatchObject({ sortBy });
    }
  });

  it("planPerformancePdfStrategy ajusta parámetros y orden", () => {
    expect(
      planPerformancePdfStrategy.buildRequests({
        lineId: "",
        sort: null,
      }),
    ).toEqual([{ kind: "lines-comparison", params: {} }]);
    expect(
      planPerformancePdfStrategy.buildRequests({
        lineId: "1",
        sort: { key: "high", direction: "desc" },
      }),
    ).toEqual([
      {
        kind: "lines-comparison",
        params: { id_line: "1" },
        sortBy: "high",
        order: "desc",
      },
    ]);
    const sortMap: Record<string, string> = {
      plan: "id_plan",
      line: "line",
      system: "system",
      tasks: "total_task_count",
      high: "high",
      medium: "medium",
      low: "low",
    };
    for (const [key, sortBy] of Object.entries(sortMap)) {
      expect(
        planPerformancePdfStrategy.buildRequests({
          lineId: "",
          sort: { key, direction: "asc" },
        })[0],
      ).toMatchObject({ sortBy });
    }
  });

  it("criticalityReinspectionsPdfStrategy genera tres PDFs con filtro de línea", () => {
    expect(
      criticalityReinspectionsPdfStrategy.buildRequests({ lineId: "" }),
    ).toEqual([
      { kind: "criticality-performance", params: {} },
      { kind: "top-non-compliance", params: {} },
      { kind: "reinspection-vs-shift", params: {} },
    ]);
    expect(
      criticalityReinspectionsPdfStrategy.buildRequests({ lineId: "2" }),
    ).toEqual([
      { kind: "criticality-performance", params: { id_line: "2" } },
      { kind: "top-non-compliance", params: { id_line: "2" } },
      { kind: "reinspection-vs-shift", params: { id_line: "2" } },
    ]);
  });

  it("el registry expone las seis estrategias por clave", () => {
    expect(Object.keys(PDF_STRATEGY_REGISTRY)).toEqual([
      "generated-plans",
      "most-executed-tasks",
      "validated-plans",
      "operator-performance",
      "plan-performance",
      "criticality-reinspections",
    ]);
    for (const key of Object.keys(
      PDF_STRATEGY_REGISTRY,
    ) as Array<keyof typeof PDF_STRATEGY_REGISTRY>) {
      expect(getPdfStrategy(key)).toBe(PDF_STRATEGY_REGISTRY[key]);
    }
  });
});

describe("ReportService", () => {
  it("delega cada reporte y la exportación en el gateway y constructores", async () => {
    const getReportPdf = vi
      .spyOn(ReportGateway.prototype, "getReportPdf")
      .mockResolvedValue({
        blob: new Blob(["pdf"]),
        filename: "reporte.pdf",
      });
    vi.spyOn(ReportGateway.prototype, "resolveLines").mockResolvedValue([]);
    vi.spyOn(ReportGateway.prototype, "loadLines").mockResolvedValue([]);
    vi.spyOn(
      ReportGateway.prototype,
      "loadOperatorPlanSummaries",
    ).mockResolvedValue([]);
    vi.spyOn(ReportGateway.prototype, "loadPlanInfoMap").mockResolvedValue(
      new Map(),
    );
    vi.spyOn(ReportGateway.prototype, "fetchReport").mockResolvedValue(
      backendReport(),
    );
    vi.spyOn(ReportGateway.prototype, "loadAllPlanSummaries").mockResolvedValue(
      [],
    );
    vi.spyOn(ReportGateway.prototype, "loadPlanDetails").mockResolvedValue(
      new Map(),
    );
    vi.spyOn(
      ReportGateway.prototype,
      "loadPlanInterventions",
    ).mockResolvedValue(new Map());
    vi.spyOn(
      ReportGateway.prototype,
      "loadPlanAssignments",
    ).mockResolvedValue([]);
    vi.spyOn(ReportGateway.prototype, "loadLineOperators").mockResolvedValue([]);
    vi.spyOn(ReportGateway.prototype, "loadOperatorShifts").mockResolvedValue(
      new Map(),
    );
    vi.spyOn(ReportGateway.prototype, "loadAllReinspections").mockResolvedValue(
      [],
    );
    const http = {} as unknown as HttpClient;
    const service = new ReportService(http);

    await expect(
      service.getReportPdf({ kind: "line-plans", params: { id_line: "1" } }),
    ).resolves.toMatchObject({ filename: "reporte.pdf" });
    expect(getReportPdf).toHaveBeenCalledWith({
      kind: "line-plans",
      params: { id_line: "1" },
    });

    expect((await service.getGeneratedPlans({ days: 30 })).rows).toEqual([]);
    expect((await service.getMostExecutedTasks({ days: 30 })).rows).toEqual([]);
    expect((await service.getValidatedPlans({ days: 30 })).rows).toEqual([]);
    expect((await service.getOperatorSeverity({ days: 30 })).rows).toEqual([]);
    expect((await service.getPlanPerformance({ days: 30 })).plans).toEqual([]);
    expect((await service.getCriticalityReinspection({ days: 30 })).lines).toEqual(
      [],
    );
  });
});
