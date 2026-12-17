import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import {
  recordInterventionSchema,
  requestInterventionReinspectionSchema,
  resolveReinspectionSchema,
} from "./application/schemas/execution.schemas";
import { executionSearchSchema } from "./application/schemas/executionSearch.schema";
import { createExecutionUseCases } from "./application/executionUseCases";
import {
  EXECUTION_TRANSITIONS,
  REINSPECTION_TRANSITIONS,
  canExecuteAction,
  canReinspectionAction,
  isReinspectionOpen,
} from "./domain/state/executionWorkflow";
import {
  ExecutionMapper,
  resultFromBackend,
  resultToBackend,
} from "./infrastructure/mappers/ExecutionMapper";
import type {
  AssignmentAPI,
  InterventionAPI,
  LineReadAPI,
  OperatorLinePlansAPI,
  PlanDetailAPI,
  PlanReadAPI,
  ReinspectionAPI,
} from "./infrastructure/mappers/ExecutionAPI";
import { ExecutionService } from "./infrastructure/services/ExecutionService";
import {
  createInitialExecutionState,
  executionReducer,
} from "./presentation/state/executionReducer";
import { useCompatReinspections } from "./presentation/hooks/useCompatReinspections";
import { useCompatReinspection } from "./presentation/hooks/useCompatReinspection";
import { useCompletePlan } from "./presentation/hooks/useCompletePlan";
import { useRecordIntervention } from "./presentation/hooks/useRecordIntervention";
import { useExecutionScope } from "./presentation/hooks/useExecutionScope";
import { useExecutionPlans } from "./presentation/hooks/useExecutionPlans";
import { useOperatorOverview } from "./presentation/hooks/useOperatorOverview";
import { usePlanInterventions } from "./presentation/hooks/usePlanInterventions";
import { useSupportTechnicians } from "./presentation/hooks/useSupportTechnicians";
import { executionUseCases } from "./composition";
import { renderHookWithQuery } from "#/test/render";
import { ValidationError } from "#/shared/errors/ValidationError";
import { AppError } from "#/shared/errors/AppError";
import { renderHook, waitFor as waitForHook } from "@testing-library/react";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { makeSession, makeUser, userForRole } from "#/test/factories";
import type { HttpClient } from "#/shared/http/httpClient";
import type { ExecutionScope } from "./domain/repositories/ExecutionRepository";

const lineRead = (overrides: Partial<LineReadAPI> = {}): LineReadAPI => ({
  id_line: 1,
  name: "Línea 1",
  production_process: "Envasado",
  ...overrides,
});

const planRead = (overrides: Partial<PlanReadAPI> = {}): PlanReadAPI => ({
  id_plan: 7,
  creation_date: "2026-06-01T10:00:00.000Z",
  status: "in_execution",
  criticality_level: "medium",
  preventive_percentage: 50,
  corrective_percentage: 30,
  predictive_percentage: 20,
  system_coverage: 5,
  total_task_count: 10,
  id_line: 1,
  line_name: "Línea 1",
  id_creator_technician: 10,
  creator_name: "Laura",
  id_origin_revision: null,
  is_assigned: false,
  ...overrides,
});

const planDetail = (overrides: Partial<PlanDetailAPI> = {}): PlanDetailAPI => ({
  ...planRead(),
  tasks: [
    {
      id_task: 100,
      description: "Revisar rodamientos",
      type: "preventive",
      criticality_level: "medium",
      id_equipment: 1,
      equipment_name: "Bomba",
      id_creator_technician: 10,
      creator_name: "Laura",
    },
    {
      id_task: 101,
      description: "Cambiar sello",
      type: "corrective",
      criticality_level: "high",
      id_equipment: 1,
      equipment_name: "Bomba",
      id_creator_technician: 11,
      creator_name: "Pedro",
    },
  ],
  actual_type_counts: { preventive: 1, corrective: 1 },
  actual_equipment_count: 1,
  validations: [
    {
      id_validation: 1,
      validation_date: "2026-06-02T10:00:00.000Z",
      observations: null,
      id_technician: 10,
      technician_name: "Laura",
    },
  ],
  revisions: [],
  ...overrides,
}) as PlanDetailAPI;

const interventionApi = (
  overrides: Partial<InterventionAPI> = {},
): InterventionAPI => ({
  id_intervention: 300,
  occurred_at: "2026-06-03T10:00:00.000Z",
  result: "fulfilled",
  observations: "Sin novedades",
  id_plan: 7,
  id_task: 100,
  task_description: "Revisar rodamientos",
  id_operator: 20,
  operator_name: "Carlos",
  ...overrides,
});

const assignmentApi = (
  overrides: Partial<AssignmentAPI> = {},
): AssignmentAPI => ({
  id_operator: 20,
  operator_name: "Carlos",
  assignment_date: "2026-06-02T10:00:00.000Z",
  id_plan: 7,
  ...overrides,
});

const reinspectionApi = (
  overrides: Partial<ReinspectionAPI> = {},
): ReinspectionAPI => ({
  id_reinspection: 500,
  request_date: "2026-06-04T10:00:00.000Z",
  reason: "Requiere revisión adicional",
  status: "pending",
  manual_result: null,
  resolution_date: null,
  id_intervention: 300,
  id_plan: 7,
  id_task: 100,
  task_description: "Revisar rodamientos",
  id_operator: 20,
  operator_name: "Carlos",
  id_additional_technician: null,
  additional_technician_name: null,
  id_resolver_technician: null,
  resolver_technician_name: null,
  ...overrides,
});

describe("schemas de ejecución", () => {
  it("recordInterventionSchema valida ids, resultado y notas", () => {
    expect(
      recordInterventionSchema.parse({
        planId: "7",
        taskId: "100",
        result: "con-observaciones",
        notes: "  Revisar fuga ",
      }),
    ).toEqual({
      planId: "7",
      taskId: "100",
      result: "con-observaciones",
      notes: "Revisar fuga",
    });
    expect(
      recordInterventionSchema.safeParse({
        planId: "0",
        taskId: "100",
        result: "conforme",
        notes: "ok",
      }).success,
    ).toBe(false);
    expect(
      recordInterventionSchema.safeParse({
        planId: "7",
        taskId: "100",
        result: "otro",
        notes: "ok",
      }).success,
    ).toBe(false);
    expect(
      recordInterventionSchema.safeParse({
        planId: "7",
        taskId: "100",
        result: "conforme",
        notes: "   ",
      }).success,
    ).toBe(false);
    expect(
      recordInterventionSchema.safeParse({
        planId: "7",
        taskId: "100",
        result: "conforme",
        notes: "x".repeat(1001),
      }).success,
    ).toBe(false);
    expect(
      recordInterventionSchema.safeParse({
        planId: "7",
        taskId: "100",
        result: "conforme",
        notes: "ok",
        extra: 1,
      }).success,
    ).toBe(false);
  });

  it("requestInterventionReinspectionSchema valida motivo mínimo y técnico opcional", () => {
    expect(
      requestInterventionReinspectionSchema.parse({
        interventionId: "300",
        reason: "  Motivo válido  ",
      }),
    ).toEqual({ interventionId: "300", reason: "Motivo válido" });
    expect(
      requestInterventionReinspectionSchema.safeParse({
        interventionId: "300",
        reason: "corta",
      }).success,
    ).toBe(false);
    expect(
      requestInterventionReinspectionSchema.safeParse({
        interventionId: "300",
        reason: "12345678",
      }).success,
    ).toBe(true);
    expect(
      requestInterventionReinspectionSchema.safeParse({
        interventionId: "300",
        reason: "x".repeat(1001),
      }).success,
    ).toBe(false);
    expect(
      requestInterventionReinspectionSchema.safeParse({
        interventionId: "300",
        reason: "Motivo válido",
        supportTechnicianId: "0",
      }).success,
    ).toBe(false);
    expect(
      requestInterventionReinspectionSchema.safeParse({
        interventionId: "300",
        reason: "Motivo válido",
        supportTechnicianId: "10",
      }).success,
    ).toBe(true);
    expect(
      requestInterventionReinspectionSchema.safeParse({
        interventionId: "300",
        reason: "Motivo válido",
        extra: true,
      }).success,
    ).toBe(false);
  });

  it("resolveReinspectionSchema valida id y resultado manual", () => {
    expect(
      resolveReinspectionSchema.parse({
        reinspectionId: "500",
        manualResult: "discarded",
      }),
    ).toEqual({ reinspectionId: "500", manualResult: "discarded" });
    expect(
      resolveReinspectionSchema.safeParse({
        reinspectionId: "0",
        manualResult: "confirmed",
      }).success,
    ).toBe(false);
    expect(
      resolveReinspectionSchema.safeParse({
        reinspectionId: "500",
        manualResult: "other",
      }).success,
    ).toBe(false);
    expect(
      resolveReinspectionSchema.safeParse({
        reinspectionId: "500",
        manualResult: "corrected",
        extra: 1,
      }).success,
    ).toBe(false);
  });

  it("executionSearchSchema acepta solo dígitos y cae a plan vacío", () => {
    expect(executionSearchSchema.parse({ plan: " 123 " })).toEqual({
      plan: "123",
    });
    expect(executionSearchSchema.parse({ plan: "abc" })).toEqual({ plan: "" });
    expect(executionSearchSchema.parse({})).toEqual({ plan: "" });
    expect(executionSearchSchema.parse(null)).toEqual({ plan: "" });
    expect(executionSearchSchema.parse("no-objeto")).toEqual({ plan: "" });
  });
});

describe("máquinas de estado de ejecución", () => {
  it("expone las transiciones configuradas", () => {
    expect(EXECUTION_TRANSITIONS).toHaveLength(3);
    expect(REINSPECTION_TRANSITIONS).toHaveLength(1);
  });

  it("record-intervention se permite desde asignado y en-ejecucion", () => {
    expect(canExecuteAction("record-intervention", "asignado")).toBe(true);
    expect(canExecuteAction("record-intervention", "en-ejecucion")).toBe(true);
    expect(canExecuteAction("record-intervention", "completado")).toBe(false);
  });

  it("complete solo se permite desde en-ejecucion", () => {
    expect(canExecuteAction("complete", "en-ejecucion")).toBe(true);
    expect(canExecuteAction("complete", "asignado")).toBe(false);
    expect(canExecuteAction("complete", "completado")).toBe(false);
  });

  it("las reinspecciones solo se resuelven desde pendiente y quedan atendidas", () => {
    expect(canReinspectionAction("resolve", "pendiente")).toBe(true);
    expect(canReinspectionAction("resolve", "atendida")).toBe(false);
    expect(isReinspectionOpen("pendiente")).toBe(true);
    expect(isReinspectionOpen("atendida")).toBe(false);
  });
});

describe("casos de uso de ejecución", () => {
  function fakeRepo() {
    return {
      list: vi.fn(async () => []),
      completePlan: vi.fn(async () => ({
        id: "7",
        code: "PM-2026-007",
        lineName: "Línea 1",
        status: "completado" as const,
        progress: 100,
        tasks: [],
        operators: [],
        reinspections: [],
      })),
      recordIntervention: vi.fn(async () => {}),
      listPlanInterventions: vi.fn(async () => []),
      requestInterventionReinspection: vi.fn(async () => ({
        id: "500",
        reason: "Motivo",
        status: "pendiente" as const,
        createdAt: new Date(),
      })),
      listCompatReinspections: vi.fn(async () => []),
      getCompatReinspection: vi.fn(async () => ({
        id: "500",
        reason: "Motivo",
        status: "pendiente" as const,
        createdAt: new Date(),
      })),
      resolveCompatReinspection: vi.fn(async () => ({
        id: "500",
        reason: "Motivo",
        status: "atendida" as const,
        createdAt: new Date(),
      })),
      getOperatorPlans: vi.fn(async () => []),
      getOperatorLines: vi.fn(async () => []),
      getSupportTechnicians: vi.fn(async () => []),
    };
  }

  const scope: ExecutionScope = { role: "admin", lineIds: ["1"] };

  it("delega consultas y overview combinando planes y líneas", async () => {
    const repo = fakeRepo();
    const useCases = createExecutionUseCases(repo);
    await useCases.listExecutionPlans(scope);
    expect(repo.list).toHaveBeenCalledWith(scope);
    await useCases.listPlanInterventions(scope, "7");
    expect(repo.listPlanInterventions).toHaveBeenCalledWith(scope, "7");
    await useCases.listCompatReinspections(scope, { status: "pendiente" });
    expect(repo.listCompatReinspections).toHaveBeenCalledWith(scope, {
      status: "pendiente",
    });
    await useCases.getCompatReinspection(scope, "500");
    expect(repo.getCompatReinspection).toHaveBeenCalledWith(scope, "500");
    await useCases.getSupportTechnicians(scope, "7");
    expect(repo.getSupportTechnicians).toHaveBeenCalledWith(scope, "7");
    const overview = await useCases.getOperatorOverview();
    expect(overview).toEqual({ plans: [], lines: [] });
  });

  it("completar plan solo permite operario, jefe o admin", async () => {
    const repo = fakeRepo();
    const useCases = createExecutionUseCases(repo);
    expect(() =>
      useCases.completeExecutionPlan(userForRole("technician"), "7"),
    ).toThrow(
      expect.objectContaining({ code: "PLAN_COMPLETE_FORBIDDEN" }),
    );
    for (const role of ["operator", "boss", "admin"] as const) {
      await useCases.completeExecutionPlan(userForRole(role), "7");
    }
    expect(repo.completePlan).toHaveBeenCalledTimes(3);
    expect(repo.completePlan).toHaveBeenCalledWith("7");
  });

  it("registrar intervención solo permite operario y valida datos", async () => {
    const repo = fakeRepo();
    const useCases = createExecutionUseCases(repo);
    const operator = userForRole("operator");
    await expect(
      useCases.recordIntervention(userForRole("technician"), {
        planId: "7",
        taskId: "100",
        result: "conforme",
        notes: "ok",
      }),
    ).rejects.toMatchObject({ code: "EXECUTION_RECORD_FORBIDDEN" });
    await expect(
      useCases.recordIntervention(operator, {
        planId: "7",
        taskId: "100",
        result: "conforme",
        notes: "  ",
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(repo.recordIntervention).not.toHaveBeenCalled();

    await useCases.recordIntervention(operator, {
      planId: "7",
      taskId: "100",
      result: "con-observaciones",
      notes: "  Revisar fuga ",
    });
    expect(repo.recordIntervention).toHaveBeenCalledWith({
      planId: "7",
      taskId: "100",
      result: "con-observaciones",
      notes: "Revisar fuga",
    });
  });

  it("solicitar reinspección solo permite operario y valida motivo/técnico", async () => {
    const repo = fakeRepo();
    const useCases = createExecutionUseCases(repo);
    expect(() =>
      useCases.requestInterventionReinspection(userForRole("boss"), {
        interventionId: "300",
        reason: "Motivo válido",
      }),
    ).toThrow(expect.objectContaining({ code: "REINSPECTION_FORBIDDEN" }));
    const operator = userForRole("operator");
    expect(() =>
      useCases.requestInterventionReinspection(operator, {
        interventionId: "300",
        reason: "corta",
      }),
    ).toThrow(ValidationError);
    await useCases.requestInterventionReinspection(operator, {
      interventionId: "300",
      reason: "  Motivo suficiente  ",
      supportTechnicianId: "10",
    });
    expect(repo.requestInterventionReinspection).toHaveBeenCalledWith({
      interventionId: "300",
      reason: "Motivo suficiente",
      supportTechnicianId: "10",
    });
    await useCases.requestInterventionReinspection(operator, {
      interventionId: "300",
      reason: "Motivo sin apoyo",
    });
    expect(repo.requestInterventionReinspection).toHaveBeenLastCalledWith({
      interventionId: "300",
      reason: "Motivo sin apoyo",
    });
  });

  it("resolver reinspección solo permite técnico y valida resultado manual", async () => {
    const repo = fakeRepo();
    const useCases = createExecutionUseCases(repo);
    expect(() =>
      useCases.resolveReinspection(userForRole("admin"), {
        reinspectionId: "500",
        manualResult: "confirmed",
      }),
    ).toThrow(
      expect.objectContaining({ code: "REINSPECTION_RESOLVE_FORBIDDEN" }),
    );
    const technician = userForRole("technician");
    expect(() =>
      useCases.resolveReinspection(technician, {
        reinspectionId: "500",
        // @ts-expect-error valor inválido en tiempo de ejecución
        manualResult: "otro",
      }),
    ).toThrow(ValidationError);
    await useCases.resolveReinspection(technician, {
      reinspectionId: "500",
      manualResult: "corrected",
    });
    expect(repo.resolveCompatReinspection).toHaveBeenCalledWith({
      reinspectionId: "500",
      manualResult: "corrected",
    });
  });
});

describe("ExecutionMapper", () => {
  it("convierte resultados de ida y vuelta entre backend y dominio", () => {
    expect(resultToBackend("conforme")).toBe("fulfilled");
    expect(resultToBackend("con-observaciones")).toBe("partial");
    expect(resultToBackend("no-ejecutada")).toBe("unfulfilled");
    expect(resultFromBackend("fulfilled")).toBe("conforme");
    expect(resultFromBackend("partial")).toBe("con-observaciones");
    expect(resultFromBackend("unfulfilled")).toBe("no-ejecutada");
  });

  it("mapea plan de ejecución con tareas, última intervención y asignaciones", () => {
    const assignments = [
      assignmentApi({ id_operator: 20, operator_name: "Carlos" }),
    ];
    const interventions = [
      interventionApi({
        id_task: 100,
        occurred_at: "2026-06-03T10:00:00.000Z",
        result: "partial",
        observations: "Primera",
      }),
      interventionApi({
        id_task: 100,
        occurred_at: "2026-06-05T10:00:00.000Z",
        result: "fulfilled",
        observations: "Última",
      }),
    ];
    const plan = ExecutionMapper.toExecutionPlan(
      planRead(),
      planDetail(),
      interventions,
      assignments,
      [
        reinspectionApi({ id_plan: 7 }),
        reinspectionApi({ id_plan: 99, id_reinspection: 501 }),
      ],
    );
    expect(plan).toMatchObject({
      id: "7",
      code: "PM-2026-007",
      lineName: "Línea 1",
      status: "en-ejecucion",
      progress: 50,
      operators: ["Carlos"],
      tasks: [
        {
          id: "100",
          completed: true,
          result: "conforme",
          notes: "Última",
          assigneeId: "20",
          assigneeName: "Carlos",
        },
        {
          id: "101",
          completed: false,
          assigneeId: "20",
        },
      ],
    });
    expect(plan.tasks[0]?.completedAt).toEqual(new Date("2026-06-05T10:00:00.000Z"));
    expect(plan.reinspections).toHaveLength(1);
    expect(plan.reinspections[0]?.planCode).toBe("PM-2026-007");
  });

  it("mapea estados, operadores de intervenciones y fallback de operarios", () => {
    expect(
      ExecutionMapper.toExecutionPlan(
        planRead({ status: "completed" }),
        planDetail({ tasks: [] }),
        [],
        [],
        [],
      ),
    ).toMatchObject({ status: "completado", progress: 0, operators: [] });

    expect(
      ExecutionMapper.toExecutionPlan(
        planRead({ status: "approved" }),
        planDetail(),
        [
          interventionApi({ id_operator: 20, operator_name: "Carlos" }),
          interventionApi({ id_operator: 20, operator_name: "Carlos" }),
          interventionApi({ id_operator: 21, operator_name: "Diana" }),
        ],
        null,
        [],
        ["Respaldo"],
      ).operators,
    ).toEqual(["Carlos", "Diana"]);

    const noData = ExecutionMapper.toExecutionPlan(
      planRead({ status: "approved" }),
      planDetail({ tasks: [] }),
      [interventionApi({ operator_name: "" })],
      [
        assignmentApi({ id_operator: 20, operator_name: "Carlos" }),
        assignmentApi({ id_operator: 21, operator_name: "Diana" }),
      ],
      [],
      ["Respaldo"],
    );
    expect(noData.status).toBe("asignado");
    expect(noData.operators).toEqual(["Carlos", "Diana"]);
    expect(noData.tasks.every((task) => task.assigneeId === undefined)).toBe(true);

    const fallback = ExecutionMapper.toExecutionPlan(
      planRead({ status: "approved" }),
      planDetail({ tasks: [] }),
      [],
      null,
      [],
      ["Respaldo"],
    );
    expect(fallback.operators).toEqual(["Respaldo"]);
  });

  it("mapea reinspección con y sin resultado manual, apoyo, resolutor y plan", () => {
    const mapped = ExecutionMapper.toReinspection(
      reinspectionApi({
        status: "attended",
        manual_result: "corrected",
        resolution_date: "2026-06-06T10:00:00.000Z",
        additional_technician_name: "Apoyo",
        resolver_technician_name: "Resolutor",
      }),
      {
        id: "7",
        code: "PM-2026-007",
        lineId: "1",
        lineName: "Línea 1",
      },
    );
    expect(mapped).toMatchObject({
      id: "500",
      planId: "7",
      planCode: "PM-2026-007",
      lineId: "1",
      lineName: "Línea 1",
      status: "atendida",
      manualResult: "corrected",
      result: "Corregido",
      supportTechnicianName: "Apoyo",
      resolverTechnicianName: "Resolutor",
      closedAt: new Date("2026-06-06T10:00:00.000Z"),
    });
    const pending = ExecutionMapper.toReinspection(reinspectionApi());
    expect(pending).toMatchObject({
      status: "pendiente",
      planCode: "Plan #7",
    });
    expect(pending.manualResult).toBeUndefined();
    expect(pending.result).toBeUndefined();
    expect(pending.supportTechnicianName).toBeUndefined();
    expect(pending.closedAt).toBeUndefined();
    expect(
      ExecutionMapper.toReinspection(
        reinspectionApi({ status: "attended", manual_result: "discarded" }),
      ).result,
    ).toBe("Descartado");
    expect(
      ExecutionMapper.toReinspection(
        reinspectionApi({ status: "attended", manual_result: "confirmed" }),
      ).result,
    ).toBe("Confirmado (conforme)");
  });

  it("mapea intervenciones, planes de operario, líneas y técnicos de apoyo", () => {
    const intervention = ExecutionMapper.toIntervention(
      interventionApi({ observations: null, result: "unfulfilled" }),
      { id: "7", code: "PM-2026-007", lineId: "1", lineName: "Línea 1" },
    );
    expect(intervention).toMatchObject({
      id: "300",
      planCode: "PM-2026-007",
      lineId: "1",
      lineName: "Línea 1",
      result: "no-ejecutada",
      notes: "",
    });
    const noRef = ExecutionMapper.toIntervention(interventionApi());
    expect(noRef.planCode).toBe("Plan #7");
    expect(noRef.lineId).toBe("");
    expect(noRef.lineName).toBe("Línea");

    const groups: OperatorLinePlansAPI[] = [
      {
        line: lineRead(),
        plans: [
          {
            assignment_date: "2026-06-02T10:00:00.000Z",
            plan: planRead({ status: "completed" }),
          },
        ],
      },
    ];
    expect(ExecutionMapper.toOperatorPlans(groups)).toEqual([
      {
        line: { id: "1", name: "Línea 1", process: "Envasado" },
        plans: [
          {
            assignmentDate: "2026-06-02T10:00:00.000Z",
            plan: {
              id: "7",
              code: "PM-2026-007",
              lineId: "1",
              lineName: "Línea 1",
              status: "completado",
              createdAt: new Date("2026-06-01T10:00:00.000Z"),
            },
          },
        ],
      },
    ]);
    expect(ExecutionMapper.toOperatorLines([lineRead()])).toEqual([
      { id: "1", name: "Línea 1", process: "Envasado" },
    ]);
    expect(ExecutionMapper.supportTechniciansFromDetail(planDetail())).toEqual([
      { id: "10", name: "Laura" },
      { id: "11", name: "Pedro" },
    ]);
  });
});

interface ExecutionBackend {
  plans: PlanReadAPI[];
  details: Record<number, PlanDetailAPI>;
  interventions: Record<number, InterventionAPI[]>;
  assignments: Record<number, AssignmentAPI[]>;
  reinspections: ReinspectionAPI[];
  operatorGroups: OperatorLinePlansAPI[];
  operatorLines: LineReadAPI[];
  pageCap?: number;
  fail?: (method: string, path: string) => Error | undefined;
  postResult?: (path: string, body: unknown) => unknown;
}

function createExecutionBackend(
  overrides: Partial<ExecutionBackend> = {},
): ExecutionBackend {
  return {
    plans: [planRead()],
    details: { 7: planDetail() },
    interventions: { 7: [interventionApi()] },
    assignments: { 7: [assignmentApi()] },
    reinspections: [reinspectionApi()],
    operatorGroups: [
      {
        line: lineRead(),
        plans: [
          {
            assignment_date: "2026-06-02T10:00:00.000Z",
            plan: planRead(),
          },
        ],
      },
    ],
    operatorLines: [lineRead()],
    ...overrides,
  };
}

function createExecutionService(backend = createExecutionBackend()) {
  const http = {
    get: vi.fn(async (url: string) => {
      const parsed = new URL(url, "http://localhost:8000");
      const path = parsed.pathname;
      const failure = backend.fail?.("GET", path);
      if (failure) throw failure;
      const query = parsed.searchParams;
      const limit = Number(query.get("limit") ?? 200);
      const offset = Number(query.get("offset") ?? 0);

      if (path === "/operators/me/plans") {
        return { data: backend.operatorGroups };
      }
      if (path === "/operators/me/lines") {
        return { data: backend.operatorLines };
      }
      if (path === "/plans") {
        const pageSize = Math.min(limit, backend.pageCap ?? 200);
        const items = backend.plans.slice(offset, offset + pageSize);
        return {
          data: { items, total: backend.plans.length, limit, offset },
        };
      }
      if (path === "/reinspections") {
        const status = query.get("status");
        const planId = query.get("id_plan");
        const filtered = backend.reinspections.filter((item) => {
          if (status === "pending" && item.status !== "pending") return false;
          if (status === "attended" && item.status !== "attended") return false;
          if (planId && String(item.id_plan) !== planId) return false;
          return true;
        });
        const pageSize = Math.min(limit, backend.pageCap ?? 200);
        const items = filtered.slice(offset, offset + pageSize);
        return {
          data: { items, total: filtered.length, limit, offset },
        };
      }
      const detailMatch = /^\/plans\/(\d+)$/.exec(path);
      if (detailMatch) {
        return { data: backend.details[Number(detailMatch[1])] };
      }
      const interventionsMatch = /^\/plans\/(\d+)\/interventions$/.exec(path);
      if (interventionsMatch) {
        return {
          data: backend.interventions[Number(interventionsMatch[1])] ?? [],
        };
      }
      const assignmentsMatch = /^\/plans\/(\d+)\/assignments$/.exec(path);
      if (assignmentsMatch) {
        return {
          data: backend.assignments[Number(assignmentsMatch[1])] ?? [],
        };
      }
      const reinspectionMatch = /^\/reinspections\/(\d+)$/.exec(path);
      if (reinspectionMatch) {
        const found = backend.reinspections.find(
          (item) => String(item.id_reinspection) === reinspectionMatch[1],
        );
        if (!found) throw new AppError("X", "No encontrada");
        return { data: found };
      }
      throw new Error(`GET inesperado ${url}`);
    }),
    post: vi.fn(async (url: string, body: unknown) => {
      const parsed = new URL(url, "http://localhost:8000");
      const path = parsed.pathname;
      const failure = backend.fail?.("POST", path);
      if (failure) throw failure;
      if (backend.postResult) {
        return { data: backend.postResult(path, body) };
      }
      if (/^\/plans\/\d+\/complete$/.test(path)) {
        return { data: planDetail() };
      }
      if (/^\/plans\/\d+\/interventions$/.test(path)) {
        return { data: interventionApi() };
      }
      if (/^\/interventions\/\d+\/reinspections$/.test(path)) {
        return { data: reinspectionApi() };
      }
      if (/^\/reinspections\/\d+\/resolve$/.test(path)) {
        return {
          data: reinspectionApi({
            status: "attended",
            manual_result: "confirmed",
          }),
        };
      }
      throw new Error(`POST inesperado ${url}`);
    }),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    getBlob: vi.fn(),
  };
  return {
    service: new ExecutionService(http as unknown as HttpClient),
    http,
    backend,
  };
}

describe("ExecutionService", () => {
  it("lista planes del operario desde /operators/me/plans sin duplicar", async () => {
    const backend = createExecutionBackend({
      operatorGroups: [
        {
          line: lineRead(),
          plans: [
            { assignment_date: "2026-06-02", plan: planRead() },
            { assignment_date: "2026-06-02", plan: planRead() },
          ],
        },
      ],
      reinspections: [
        reinspectionApi(),
        reinspectionApi({ id_plan: 99, id_reinspection: 9 }),
      ],
    });
    const { service, http } = createExecutionService(backend);
    const plans = await service.list({
      role: "operator",
      operatorId: "20",
      userName: "Carlos",
    });
    expect(plans).toHaveLength(1);
    expect(plans[0]).toMatchObject({
      id: "7",
      status: "en-ejecucion",
      operators: ["Carlos"],
    });
    expect(plans[0]?.reinspections).toHaveLength(1);
    expect(
      http.get.mock.calls.some(([url]) => String(url).startsWith("/plans?")),
    ).toBe(false);
  });

  it("lista planes de admin con paginación, asignaciones y filtro de estados finales", async () => {
    const backend = createExecutionBackend({
      pageCap: 2,
      plans: [
        planRead({ id_plan: 7 }),
        planRead({ id_plan: 8, status: "rejected" }),
        planRead({ id_plan: 9, status: "approved" }),
        planRead({ id_plan: 10, status: "completed" }),
      ],
      details: {
        7: planDetail(),
        9: planDetail({ ...planRead({ id_plan: 9, status: "approved" }) }),
        10: planDetail({ ...planRead({ id_plan: 10, status: "completed" }) }),
      },
      interventions: {
        7: [interventionApi()],
        9: [],
        10: [],
      },
      assignments: {
        7: [assignmentApi()],
        9: [assignmentApi({ id_operator: 21, operator_name: "Diana" })],
        10: [],
      },
    });
    const { service, http } = createExecutionService(backend);
    const plans = await service.list({ role: "admin", lineIds: ["1"] });
    expect(plans.map((plan) => plan.id)).toEqual(["7", "9", "10"]);
    expect(plans[0]?.operators).toEqual(["Carlos"]);
    expect(plans[1]?.operators).toEqual(["Diana"]);
    expect(
      http.get.mock.calls.some(([url]) =>
        String(url).includes("/plans/8/"),
      ),
    ).toBe(false);
    expect(
      http.get.mock.calls.filter(([url]) =>
        String(url).startsWith("/plans?limit=200"),
      ),
    ).toHaveLength(2);
  });

  it("un técnico no consulta asignaciones y obtiene operarios desde intervenciones", async () => {
    const { service, http } = createExecutionService();
    const plans = await service.list({ role: "technician", lineIds: ["1"] });
    expect(plans[0]?.operators).toEqual(["Carlos"]);
    expect(
      http.get.mock.calls.some(([url]) =>
        String(url).includes("/assignments"),
      ),
    ).toBe(false);
  });

  it("tolera fallos al cargar reinspecciones o asignaciones", async () => {
    const backend = createExecutionBackend({
      assignments: {
        7: [assignmentApi()],
      },
    });
    let failAssignments = true;
    backend.fail = (method, path) => {
      if (method === "GET" && path === "/reinspections") {
        return new Error("sin reinspecciones");
      }
      if (failAssignments && method === "GET" && path === "/plans/7/assignments") {
        return new Error("sin asignaciones");
      }
      return undefined;
    };
    const { service } = createExecutionService(backend);
    const plans = await service.list({ role: "boss", lineIds: ["1"] });
    expect(plans[0]?.reinspections).toEqual([]);
    expect(plans[0]?.operators).toEqual(["Carlos"]);
    failAssignments = false;
  });

  it("si falla el listado de planes al enriquecer referencias usa Plan #id como código", async () => {
    const backend = createExecutionBackend({
      fail: (method, path) =>
        method === "GET" && path === "/plans" ? new Error("sin permiso") : undefined,
    });
    const { service } = createExecutionService(backend);
    const items = await service.listCompatReinspections(
      { role: "boss" },
      { status: "pendiente" },
    );
    expect(items[0]?.planCode).toBe("Plan #7");
  });

  it("completa plan y tolera fallos al recargar intervenciones o reinspecciones", async () => {
    const backend = createExecutionBackend();
    let failRecurring = true;
    backend.fail = (method, path) => {
      if (
        failRecurring &&
        method === "GET" &&
        (path === "/reinspections" || path.endsWith("/interventions"))
      ) {
        return new Error("fallo tolerado");
      }
      return undefined;
    };
    const { service, http } = createExecutionService(backend);
    const completed = await service.completePlan("7");
    expect(http.post).toHaveBeenCalledWith("/plans/7/complete", {}, true);
    expect(completed.id).toBe("7");
    expect(completed.reinspections).toEqual([]);
    expect(completed.tasks[0]?.completed).toBe(false);
    failRecurring = false;
  });

  it("registra intervención con mapeo de resultado a la API", async () => {
    const { service, http } = createExecutionService();
    await service.recordIntervention({
      planId: "7",
      taskId: "100",
      result: "con-observaciones",
      notes: "Revisar fuga",
    });
    expect(http.post).toHaveBeenCalledWith(
      "/plans/7/interventions",
      {
        id_task: 100,
        result: "partial",
        observations: "Revisar fuga",
      },
      true,
    );
  });

  it("lista intervenciones de un plan con código y línea de referencia", async () => {
    const { service } = createExecutionService();
    const items = await service.listPlanInterventions(
      { role: "operator", operatorId: "20" },
      "7",
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "300",
      planCode: "PM-2026-007",
      lineId: "1",
      lineName: "Línea 1",
      result: "conforme",
    });
  });

  it("solicita reinspección con y sin técnico de apoyo", async () => {
    const { service, http } = createExecutionService();
    const created = await service.requestInterventionReinspection({
      interventionId: "300",
      reason: "Requiere revisión",
    });
    expect(http.post).toHaveBeenCalledWith(
      "/interventions/300/reinspections",
      { reason: "Requiere revisión" },
      true,
    );
    expect(created.planCode).toBe("Plan #7");
    await service.requestInterventionReinspection({
      interventionId: "300",
      reason: "Requiere revisión",
      supportTechnicianId: "10",
    });
    expect(http.post).toHaveBeenLastCalledWith(
      "/interventions/300/reinspections",
      { reason: "Requiere revisión", id_additional_technician: 10 },
      true,
    );
  });

  it("lista reinspecciones compatibles con filtros de estado y referencias", async () => {
    const backend = createExecutionBackend({
      reinspections: [
        reinspectionApi(),
        reinspectionApi({
          id_reinspection: 501,
          status: "attended",
          id_plan: 99,
        }),
      ],
    });
    const { service, http } = createExecutionService(backend);
    const attendedList = await service.listCompatReinspections(
      { role: "admin" },
      { status: "atendida" },
    );
    expect(attendedList).toHaveLength(1);
    expect(attendedList[0]).toMatchObject({ id: "501", status: "atendida" });
    const attendedUrl = http.get.mock.calls
      .map(([url]) => String(url))
      .find((url) => url.startsWith("/reinspections?"));
    expect(attendedUrl).toContain("status=attended");
    http.get.mockClear();

    const pending = await service.listCompatReinspections(
      { role: "admin" },
      { status: "pendiente", planId: "7" },
    );
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({
      id: "500",
      planCode: "PM-2026-007",
      lineName: "Línea 1",
    });
    const pendingUrl = http.get.mock.calls
      .map(([url]) => String(url))
      .find((url) => url.startsWith("/reinspections?"));
    expect(pendingUrl).toContain("status=pending");
    expect(pendingUrl).toContain("id_plan=7");

    const attended = await service.listCompatReinspections(
      { role: "operator", operatorId: "20" },
      { status: "atendida" },
    );
    expect(attended).toHaveLength(1);
    expect(attended[0]?.planCode).toBe("Plan #99");
  });

  it("obtiene reinspección individual y referencia sesgada por alcance", async () => {
    const { service, http } = createExecutionService();
    const result = await service.getCompatReinspection(
      { role: "operator", operatorId: "20" },
      "500",
    );
    expect(result.planCode).toBe("PM-2026-007");
    expect(http.get).toHaveBeenCalledWith("/reinspections/500", true);
  });

  it("consulta planes y líneas del operario", async () => {
    const { service } = createExecutionService();
    const plans = await service.getOperatorPlans();
    expect(plans[0]?.line.name).toBe("Línea 1");
    expect(plans[0]?.plans[0]?.plan.code).toBe("PM-2026-007");
    const lines = await service.getOperatorLines();
    expect(lines).toEqual([
      { id: "1", name: "Línea 1", process: "Envasado" },
    ]);
  });

  it("obtiene técnicos de apoyo únicos ordenados desde el detalle del plan", async () => {
    const backend = createExecutionBackend({
      details: {
        7: planDetail({
          tasks: [
            {
              id_task: 1,
              description: "A",
              type: "preventive",
              criticality_level: "low",
              id_equipment: 1,
              equipment_name: "B",
              id_creator_technician: 11,
              creator_name: "Pedro",
            },
            {
              id_task: 2,
              description: "B",
              type: "preventive",
              criticality_level: "low",
              id_equipment: 1,
              equipment_name: "B",
              id_creator_technician: 10,
              creator_name: "Laura",
            },
          ],
          validations: [
            {
              id_validation: 1,
              validation_date: "x",
              observations: null,
              id_technician: 11,
              technician_name: "Pedro",
            },
          ],
        }),
      },
    });
    const { service } = createExecutionService(backend);
    const technicians = await service.getSupportTechnicians(
      { role: "admin" },
      "7",
    );
    expect(technicians).toEqual([
      { id: "10", name: "Laura" },
      { id: "11", name: "Pedro" },
    ]);
  });
});

describe("executionReducer", () => {
  const task = (id: string, completed: boolean) => ({
    id,
    title: `Tarea ${id}`,
    equipmentName: "Bomba",
    type: "preventive" as const,
    criticality: "low" as const,
    completed,
  });
  const plan = (tasks: Array<ReturnType<typeof task>>) => ({
    id: "7",
    code: "PM-2026-007",
    lineName: "Línea 1",
    status: "en-ejecucion" as const,
    progress: 0,
    tasks,
    operators: [],
    reinspections: [],
  });

  it("inicia con tarea vacía y sin resolución", () => {
    expect(createInitialExecutionState()).toEqual({
      selectedTaskId: "",
      resolving: null,
    });
  });

  it("selecciona tarea y evita cambios si es la misma", () => {
    const initial = createInitialExecutionState();
    const next = executionReducer(initial, {
      type: "task/selected",
      taskId: "100",
    });
    expect(next).toEqual({ selectedTaskId: "100", resolving: null });
    expect(
      executionReducer(next, { type: "task/selected", taskId: "100" }),
    ).toBe(next);
  });

  it("task/synced conserva la tarea actual si sigue pendiente", () => {
    const state = { selectedTaskId: "1", resolving: null };
    const current = plan([task("1", false), task("2", false)]);
    expect(
      executionReducer(state, { type: "task/synced", plan: current }),
    ).toBe(state);
    expect(
      executionReducer(state, { type: "task/synced", plan: null }),
    ).toBe(state);
  });

  it("task/synced avanza a la siguiente tarea pendiente cuando la actual falta o se completó", () => {
    const state = { selectedTaskId: "1", resolving: null };
    const next = executionReducer(state, {
      type: "task/synced",
      plan: plan([task("1", true), task("2", false)]),
    });
    expect(next.selectedTaskId).toBe("2");

    const missing = executionReducer(state, {
      type: "task/synced",
      plan: plan([task("3", false)]),
    });
    expect(missing.selectedTaskId).toBe("3");

    const allDone = executionReducer(
      { selectedTaskId: "9", resolving: null },
      { type: "task/synced", plan: plan([task("1", true), task("2", true)]) },
    );
    expect(allDone.selectedTaskId).toBe("1");

    const empty = executionReducer(state, {
      type: "task/synced",
      plan: plan([]),
    });
    expect(empty.selectedTaskId).toBe("");
  });

  it("task/synced no cambia si la tarea calculada es la misma", () => {
    const state = { selectedTaskId: "2", resolving: null };
    expect(
      executionReducer(state, {
        type: "task/synced",
        plan: plan([task("1", true), task("2", false)]),
      }),
    ).toBe(state);
  });

  it("task/advancedAfterRecorded elige la siguiente tarea incompleta distinta a la registrada", () => {
    const state = { selectedTaskId: "1", resolving: null };
    const next = executionReducer(state, {
      type: "task/advancedAfterRecorded",
      plan: plan([task("1", false), task("2", true), task("3", false)]),
      recordedTaskId: "1",
    });
    expect(next.selectedTaskId).toBe("3");
    expect(
      executionReducer(state, {
        type: "task/advancedAfterRecorded",
        plan: plan([task("1", false), task("2", true)]),
        recordedTaskId: "1",
      }),
    ).toBe(state);
  });

  it("resolving/started guarda plan y reinspección y resolving/cleared lo limpia", () => {
    const initial = createInitialExecutionState();
    const currentPlan = plan([]);
    const reinspection = {
      id: "500",
      reason: "Motivo",
      status: "pendiente" as const,
      createdAt: new Date(),
    };
    const started = executionReducer(initial, {
      type: "resolving/started",
      plan: currentPlan,
      reinspection,
    });
    expect(started.resolving).toEqual({
      plan: currentPlan,
      reinspection,
    });
    const cleared = executionReducer(started, { type: "resolving/cleared" });
    expect(cleared.resolving).toBeNull();
    expect(executionReducer(cleared, { type: "resolving/cleared" })).toBe(cleared);
  });
});

describe("hooks de ejecución", () => {
  beforeEach(() => {
    useSessionStore.setState({ session: null });
  });

  it("useExecutionScope deriva el alcance del usuario y devuelve null sin sesión", () => {
    const empty = renderHook(() => useExecutionScope());
    expect(empty.result.current).toBeNull();
    useSessionStore.setState({
      session: makeSession({
        user: makeUser({
          role: "operator",
          lineIds: ["1"],
          operatorId: "20",
          name: "Carlos",
        }),
      }),
    });
    const scoped = renderHook(() => useExecutionScope());
    expect(scoped.result.current).toEqual({
      role: "operator",
      lineIds: ["1"],
      userName: "Carlos",
      operatorId: "20",
    });
  });

  it("useExecutionPlans consulta con el alcance y se deshabilita sin sesión", async () => {
    const spy = vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue([]);
    const disabled = renderHookWithQuery(() => useExecutionPlans());
    expect(disabled.result.current.fetchStatus).toBe("idle");
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const enabled = renderHookWithQuery(() => useExecutionPlans());
    await waitFor(() => expect(enabled.result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith({
      role: "admin",
      lineIds: ["1", "2"],
      userName: "Admin Planta",
    });
  });

  it("useCompletePlan invalida ejecución, planes y reportes al completar", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const spy = vi.spyOn(executionUseCases, "completeExecutionPlan").mockResolvedValue({
      id: "7",
      code: "PM-2026-007",
      lineName: "Línea 1",
      status: "completado",
      progress: 100,
      tasks: [],
      operators: [],
      reinspections: [],
    });
    const { result, client } = renderHookWithQuery(() => useCompletePlan());
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await result.current.mutateAsync("7");
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ role: "operator" }),
      "7",
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["execution"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["plans"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["reports"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["dashboard"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["operators"] });
  });

  it("useRecordIntervention valida sesión y delega en el caso de uso", async () => {
    const noSession = renderHookWithQuery(() => useRecordIntervention());
    await expect(
      noSession.result.current.mutateAsync({
        planId: "7",
        taskId: "100",
        result: "conforme",
        notes: "ok",
      }),
    ).rejects.toThrow("La sesión no está disponible.");

    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const spy = vi
      .spyOn(executionUseCases, "recordIntervention")
      .mockResolvedValue(undefined);
    const { result, client } = renderHookWithQuery(() => useRecordIntervention());
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await result.current.mutateAsync({
      planId: "7",
      taskId: "100",
      result: "conforme",
      notes: "ok",
    });
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ role: "operator" }),
      {
        planId: "7",
        taskId: "100",
        result: "conforme",
        notes: "ok",
      },
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["execution"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["reports"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["plans"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["dashboard"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["operators"] });
  });

  it("useCompatReinspections y useCompatReinspection consultan según filtros e id", async () => {
    const listSpy = vi
      .spyOn(executionUseCases, "listCompatReinspections")
      .mockResolvedValue([]);
    const getSpy = vi
      .spyOn(executionUseCases, "getCompatReinspection")
      .mockResolvedValue({
        id: "500",
        reason: "Motivo",
        status: "pendiente",
        createdAt: new Date(),
      });
    const noSessionList = renderHookWithQuery(() =>
      useCompatReinspections({ status: "pendiente" }),
    );
    expect(noSessionList.result.current.fetchStatus).toBe("idle");

    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const list = renderHookWithQuery(() =>
      useCompatReinspections({ status: "pendiente", planId: "7" }),
    );
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    expect(listSpy).toHaveBeenCalledWith(
      expect.objectContaining({ role: "admin" }),
      { status: "pendiente", planId: "7" },
    );

    const noId = renderHookWithQuery(() =>
      useCompatReinspection(undefined),
    );
    expect(noId.result.current.fetchStatus).toBe("idle");
    const withId = renderHookWithQuery(() => useCompatReinspection("500"));
    await waitFor(() => expect(withId.result.current.isSuccess).toBe(true));
    expect(getSpy).toHaveBeenCalledWith(
      expect.objectContaining({ role: "admin" }),
      "500",
    );
  });

  it("useOperatorOverview solo se habilita para operarios", async () => {
    const spy = vi
      .spyOn(executionUseCases, "getOperatorOverview")
      .mockResolvedValue({ plans: [], lines: [] });
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const admin = renderHookWithQuery(() => useOperatorOverview());
    expect(admin.result.current.fetchStatus).toBe("idle");
    expect(spy).not.toHaveBeenCalled();

    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const operator = renderHookWithQuery(() => useOperatorOverview());
    await waitFor(() => expect(operator.result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalled();
  });

  it("usePlanInterventions y useSupportTechnicians requieren plan y sesión", async () => {
    const interventionsSpy = vi
      .spyOn(executionUseCases, "listPlanInterventions")
      .mockResolvedValue([]);
    const techSpy = vi
      .spyOn(executionUseCases, "getSupportTechnicians")
      .mockResolvedValue([]);
    const noSession = renderHookWithQuery(() => usePlanInterventions("7"));
    expect(noSession.result.current.fetchStatus).toBe("idle");
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const noPlan = renderHookWithQuery(() => usePlanInterventions(undefined));
    expect(noPlan.result.current.fetchStatus).toBe("idle");
    const withPlan = renderHookWithQuery(() => usePlanInterventions("7"));
    await waitFor(() => expect(withPlan.result.current.isSuccess).toBe(true));
    expect(interventionsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ role: "admin" }),
      "7",
    );
    const techs = renderHookWithQuery(() => useSupportTechnicians("7"));
    await waitForHook(() => expect(techs.result.current.isSuccess).toBe(true));
    expect(techSpy).toHaveBeenCalledWith(
      expect.objectContaining({ role: "admin" }),
      "7",
    );
  });
});
