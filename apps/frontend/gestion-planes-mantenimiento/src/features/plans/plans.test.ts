import { describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import {
  assignPlanFormSchema,
  assignPlanSchema,
  generatePlanSchema,
  reviewPlanSchema,
  validatePlanSchema,
} from "./application/schemas/plan.schemas";
import { plansSearchSchema } from "./application/schemas/planesSearch.schema";
import { createPlanUseCases } from "./application/planUseCases";
import { canPlanAction, canReviewPlan, PLAN_STATUS_ORDER, PLAN_TRANSITIONS } from "./domain/state/planWorkflow";
import { PlanMapper } from "./infrastructure/mappers/PlanMapper";
import type {
  PlanAssignmentAPI,
  PlanDetailAPI,
  PlanInterventionAPI,
  PlanRevisionAPI,
  PlanSummaryAPI,
  PlanValidationAPI,
} from "./infrastructure/mappers/PlanAPI";
import { PlanService } from "./infrastructure/services/PlanService";
import { useGeneratePlan, usePlan, usePlans, useReviewPlan } from "./presentation/hooks/planHooks";
import { planUseCases } from "./composition";
import { ValidationError } from "#/shared/errors/ValidationError";
import { renderHookWithQuery } from "#/test/render";
import { makePlan, userForRole } from "#/test/factories";
import { planKeys } from "#/shared/query/queryKeys";
import type { HttpClient } from "#/shared/http/httpClient";
import type { SessionUser } from "#/shared/domain/auth/SessionUser";
import type { Permission } from "#/shared/domain/auth/Permission";

export const planSummaryApi = (
  overrides: Partial<PlanSummaryAPI> = {},
): PlanSummaryAPI => ({
  id_plan: 7,
  creation_date: "2026-06-01T10:00:00.000Z",
  status: "validated",
  criticality_level: "medium",
  preventive_percentage: 50,
  corrective_percentage: 30,
  predictive_percentage: 20,
  system_coverage: 5,
  total_task_count: 10,
  id_line: 1,
  line_name: "Línea 1",
  id_creator_technician: 10,
  creator_name: "Laura Técnica",
  id_origin_revision: null,
  is_assigned: false,
  ...overrides,
});

export const planDetailApi = (
  overrides: Partial<PlanDetailAPI> = {},
): PlanDetailAPI => ({
  ...planSummaryApi(),
  tasks: [
    {
      id_task: 100,
      description: "Revisar rodamientos",
      type: "preventive",
      criticality_level: "medium",
      id_equipment: 1,
      equipment_name: "Bomba",
      id_creator_technician: 10,
      creator_name: "Laura Técnica",
    },
    {
      id_task: 101,
      description: "Cambiar sello",
      type: "corrective",
      criticality_level: "high",
      id_equipment: 1,
      equipment_name: "Bomba",
      id_creator_technician: 10,
      creator_name: "Laura Técnica",
    },
  ],
  actual_type_counts: { preventive: 1, corrective: 1 },
  actual_equipment_count: 1,
  validations: [],
  revisions: [],
  ...overrides,
});

const interventionApi = (
  overrides: Partial<PlanInterventionAPI> = {},
): PlanInterventionAPI => ({
  id_intervention: 1,
  occurred_at: "2026-06-02T10:00:00.000Z",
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
  overrides: Partial<PlanAssignmentAPI> = {},
): PlanAssignmentAPI => ({
  id_operator: 20,
  operator_name: "Carlos",
  assignment_date: "2026-06-03T10:00:00.000Z",
  id_plan: 7,
  ...overrides,
});

const revisionApi = (
  overrides: Partial<PlanRevisionAPI> = {},
): PlanRevisionAPI => ({
  id_revision: 1,
  revision_date: "2026-06-04T10:00:00.000Z",
  observations: "Aprobado",
  decision: "approve",
  new_generation_criteria: null,
  id_manager: 5,
  manager_name: "Jefe",
  ...overrides,
});

const validationApi = (
  overrides: Partial<PlanValidationAPI> = {},
): PlanValidationAPI => ({
  id_validation: 1,
  validation_date: "2026-06-03T10:00:00.000Z",
  observations: null,
  id_technician: 10,
  technician_name: "Laura",
  ...overrides,
});

describe("schemas de planes", () => {
  const validGenerate = {
    lineId: "1",
    criticality: "medium" as const,
    preventivePercentage: 50,
    correctivePercentage: 30,
    predictivePercentage: 20,
    systemCoverage: 3,
    totalTaskCount: 10,
  };

  it("generatePlanSchema acepta una distribución válida y aplica valores exactos", () => {
    expect(generatePlanSchema.parse(validGenerate)).toEqual(validGenerate);
    expect(
      generatePlanSchema.safeParse({
        ...validGenerate,
        preventivePercentage: 33.4,
        correctivePercentage: 33.4,
        predictivePercentage: 33.4,
      }).success,
    ).toBe(true);
    expect(
      generatePlanSchema.parse({
        ...validGenerate,
        originRevisionId: "4",
        taskIds: ["1", "2"],
        strategy: "most_critical",
      }),
    ).toMatchObject({
      originRevisionId: "4",
      taskIds: ["1", "2"],
      strategy: "most_critical",
    });
  });

  it("generatePlanSchema rechaza porcentajes fuera de rango y sumas redondeadas inválidas", () => {
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, preventivePercentage: -1 }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, preventivePercentage: 101 }).success,
    ).toBe(false);
    const lowSum = generatePlanSchema.safeParse({
      ...validGenerate,
      preventivePercentage: 30,
      correctivePercentage: 30,
      predictivePercentage: 30,
    });
    expect(lowSum.success).toBe(false);
    if (!lowSum.success) {
      expect(lowSum.error.issues[0]?.message).toContain("suma 90%");
    }
    const highSum = generatePlanSchema.safeParse({
      ...validGenerate,
      preventivePercentage: 34,
      correctivePercentage: 34,
      predictivePercentage: 34,
    });
    expect(highSum.success).toBe(false);
    expect(
      generatePlanSchema.safeParse({
        ...validGenerate,
        preventivePercentage: 50.4,
        correctivePercentage: 30.4,
        predictivePercentage: 20.4,
      }).success,
    ).toBe(true);
  });

  it("generatePlanSchema valida cobertura, cantidad de tareas, ids y estrategia", () => {
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, systemCoverage: 0 }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({
        ...validGenerate,
        systemCoverage: 11,
        totalTaskCount: 10,
      }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, systemCoverage: 1.5 }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, totalTaskCount: 0 }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, totalTaskCount: 501 }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, totalTaskCount: 500 }).success,
    ).toBe(true);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, taskIds: [] }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, taskIds: ["1", "1"] }).success,
    ).toBe(false);
    const duplicate = generatePlanSchema.safeParse({
      ...validGenerate,
      taskIds: ["1", "1"],
    });
    if (!duplicate.success) {
      expect(duplicate.error.issues[0]?.message).toBe(
        "Hay tareas repetidas en la selección.",
      );
    }
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, strategy: "other" }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, lineId: "0" }).success,
    ).toBe(false);
    expect(
      generatePlanSchema.safeParse({ ...validGenerate, extra: true }).success,
    ).toBe(false);
  });

  it("validatePlanSchema valida id y observaciones", () => {
    expect(validatePlanSchema.parse({ planId: "7" })).toEqual({ planId: "7" });
    expect(
      validatePlanSchema.parse({ planId: "7", observations: "  texto  " }),
    ).toEqual({ planId: "7", observations: "texto" });
    expect(validatePlanSchema.safeParse({ planId: "0" }).success).toBe(false);
    expect(
      validatePlanSchema.safeParse({ planId: "7", observations: "x".repeat(1001) })
        .success,
    ).toBe(false);
    expect(validatePlanSchema.safeParse({ planId: "7", extra: 1 }).success).toBe(false);
  });

  it("reviewPlanSchema exige criterios al rechazar y los prohíbe al aprobar", () => {
    expect(
      reviewPlanSchema.parse({
        planId: "7",
        decision: "aprobar",
        observations: "ok",
      }),
    ).toEqual({ planId: "7", decision: "aprobar", observations: "ok" });
    const rejectWithout = reviewPlanSchema.safeParse({
      planId: "7",
      decision: "rechazar",
    });
    expect(rejectWithout.success).toBe(false);
    if (!rejectWithout.success) {
      expect(rejectWithout.error.issues[0]?.message).toContain(
        "Indica los criterios",
      );
    }
    expect(
      reviewPlanSchema.safeParse({
        planId: "7",
        decision: "rechazar",
        newGenerationCriteria: "   ",
      }).success,
    ).toBe(false);
    expect(
      reviewPlanSchema.parse({
        planId: "7",
        decision: "rechazar",
        newGenerationCriteria: "Cubrir más equipos",
      }).newGenerationCriteria,
    ).toBe("Cubrir más equipos");
    const approveWithCriteria = reviewPlanSchema.safeParse({
      planId: "7",
      decision: "aprobar",
      newGenerationCriteria: "No aplica",
    });
    expect(approveWithCriteria.success).toBe(false);
    if (!approveWithCriteria.success) {
      expect(approveWithCriteria.error.issues[0]?.message).toBe(
        "Los criterios solo se indican al pedir un plan nuevo.",
      );
    }
    expect(
      reviewPlanSchema.safeParse({
        planId: "7",
        decision: "aprobar",
        observations: "x".repeat(1001),
      }).success,
    ).toBe(false);
    expect(
      reviewPlanSchema.safeParse({
        planId: "7",
        decision: "aprobar",
        newGenerationCriteria: "x".repeat(2001),
      }).success,
    ).toBe(false);
    expect(
      reviewPlanSchema.safeParse({ planId: "7", decision: "aprobar", extra: 1 })
        .success,
    ).toBe(false);
  });

  it("assignPlanSchema y assignPlanFormSchema validan operarios y fechas", () => {
    expect(
      assignPlanSchema.parse({
        planId: "7",
        operatorId: "20",
        assignmentDate: "2026-06-15",
      }),
    ).toEqual({
      planId: "7",
      operatorId: "20",
      assignmentDate: "2026-06-15",
    });
    expect(
      assignPlanSchema.safeParse({
        planId: "7",
        operatorId: "0",
        assignmentDate: "2026-06-15",
      }).success,
    ).toBe(false);
    expect(
      assignPlanSchema.safeParse({
        planId: "7",
        operatorId: "20",
        assignmentDate: "2026-02-30",
      }).success,
    ).toBe(false);
    expect(
      assignPlanSchema.safeParse({
        planId: "7",
        operatorId: "20",
        assignmentDate: "2026-06-15",
        extra: 1,
      }).success,
    ).toBe(false);
    expect(
      assignPlanFormSchema.safeParse({ planId: "7", operatorIds: [] }).success,
    ).toBe(false);
    expect(
      assignPlanFormSchema.parse({ planId: "7", operatorIds: ["20", "21"] }),
    ).toEqual({ planId: "7", operatorIds: ["20", "21"] });
  });

  it("planesSearchSchema usa valores por defecto ante datos inválidos", () => {
    expect(
      plansSearchSchema.parse({ view: "table", q: "abc", status: "aprobado", line: "1" }),
    ).toEqual({ view: "table", q: "abc", status: "aprobado", line: "1" });
    expect(
      plansSearchSchema.parse({ view: "otra", q: 123, status: null, line: [] }),
    ).toEqual({ view: "board", q: "", status: "", line: "" });
    expect(plansSearchSchema.parse({})).toEqual({
      view: "board",
      q: "",
      status: "",
      line: "",
    });
  });
});

describe("planWorkflow", () => {
  const ctx = (user: SessionUser | null, permissions: Permission[]) => ({
    user,
    hasPermission: (permission: Permission) => permissions.includes(permission),
  });

  it("expone el orden de estados y transiciones esperadas", () => {
    expect(PLAN_STATUS_ORDER).toEqual([
      "borrador",
      "pendiente-revision",
      "rechazado",
      "aprobado",
      "asignado",
      "en-ejecucion",
      "completado",
    ]);
    expect(PLAN_TRANSITIONS.map((item) => item.action)).toEqual([
      "validate",
      "approve",
      "reject",
      "assign",
      "assign",
      "assign",
    ]);
    expect(
      PLAN_TRANSITIONS.filter((item) => item.action === "assign").map(
        (item) => item.from,
      ),
    ).toEqual(["aprobado", "asignado", "en-ejecucion"]);
  });

  it("valida solo desde borrador, con permiso y autorización de línea", () => {
    const technician = userForRole("technician", {
      validateLineIds: ["1"],
      lineIds: ["1", "2"],
    });
    const plan = { status: "borrador" as const, lineId: "1" };
    expect(
      canPlanAction(
        "validate",
        plan,
        ctx(technician, ["plans.validate"]),
      ),
    ).toBe(true);
    expect(
      canPlanAction(
        "validate",
        { status: "borrador", lineId: "2" },
        ctx(technician, ["plans.validate"]),
      ),
    ).toBe(false);
    expect(
      canPlanAction("validate", plan, ctx(technician, [])),
    ).toBe(false);
    expect(
      canPlanAction(
        "validate",
        { status: "pendiente-revision", lineId: "1" },
        ctx(technician, ["plans.validate"]),
      ),
    ).toBe(false);
    expect(canPlanAction("validate", plan, ctx(null, ["plans.validate"]))).toBe(
      false,
    );
  });

  it("si validateLineIds es arreglo vacío no cae al respaldo de lineIds", () => {
    const technician = userForRole("technician", {
      validateLineIds: [],
      lineIds: ["1"],
    });
    expect(
      canPlanAction(
        "validate",
        { status: "borrador", lineId: "1" },
        ctx(technician, ["plans.validate"]),
      ),
    ).toBe(false);
  });

  it("no asume autorización de validación si validateLineIds no está definido", () => {
    const technician = userForRole("technician", {
      lineIds: ["3"],
    });
    delete technician.validateLineIds;
    expect(
      canPlanAction(
        "validate",
        { status: "borrador", lineId: "3" },
        ctx(technician, ["plans.validate"]),
      ),
    ).toBe(false);
  });

  it("aprobar y rechazar requieren estado pendiente-revision y permiso de revisión", () => {
    const boss = userForRole("boss");
    const pending = { status: "pendiente-revision" as const, lineId: "1" };
    expect(canPlanAction("approve", pending, ctx(boss, ["plans.review"]))).toBe(true);
    expect(canPlanAction("reject", pending, ctx(boss, ["plans.review"]))).toBe(true);
    expect(canPlanAction("approve", pending, ctx(boss, []))).toBe(false);
    expect(
      canPlanAction("approve", { status: "borrador", lineId: "1" }, ctx(boss, ["plans.review"])),
    ).toBe(false);
    expect(canReviewPlan(pending, ctx(boss, ["plans.review"]))).toBe(true);
    expect(canReviewPlan({ status: "aprobado", lineId: "1" }, ctx(boss, ["plans.review"]))).toBe(false);
  });

  it("asignar requiere permiso y un plan aprobado o en ejecución (incluido el estado visual asignado)", () => {
    const admin = userForRole("admin");
    const approved = { status: "aprobado" as const, lineId: "1" };
    expect(canPlanAction("assign", approved, ctx(admin, ["plans.assign"]))).toBe(true);
    expect(canPlanAction("assign", approved, ctx(admin, []))).toBe(false);
    expect(
      canPlanAction("assign", { status: "asignado", lineId: "1" }, ctx(admin, ["plans.assign"])),
    ).toBe(true);
    expect(
      canPlanAction("assign", { status: "en-ejecucion", lineId: "1" }, ctx(admin, ["plans.assign"])),
    ).toBe(true);
    expect(
      canPlanAction("assign", { status: "borrador", lineId: "1" }, ctx(admin, ["plans.assign"])),
    ).toBe(false);
    expect(
      canPlanAction("assign", { status: "completado", lineId: "1" }, ctx(admin, ["plans.assign"])),
    ).toBe(false);
  });
});

describe("casos de uso de planes", () => {
  function fakeRepo() {
    return {
      getAllPlans: vi.fn(async () => [makePlan()]),
      getPlanById: vi.fn(async () => makePlan()),
      generatePlan: vi.fn(async () => makePlan()),
      validatePlan: vi.fn(async () => makePlan()),
      reviewPlan: vi.fn(async () => makePlan()),
      assignPlan: vi.fn(async () => makePlan()),
    };
  }

  it("delega consultas", async () => {
    const repo = fakeRepo();
    const useCases = createPlanUseCases(repo);
    expect(await useCases.getPlans()).toEqual([makePlan()]);
    expect(await useCases.getPlan("7")).toEqual(makePlan());
    expect(repo.getPlanById).toHaveBeenCalledWith("7");
  });

  it("valida y delega cada mutación con datos normalizados", async () => {
    const repo = fakeRepo();
    const useCases = createPlanUseCases(repo);
    await useCases.generatePlan({
      lineId: "1",
      criticality: "medium",
      preventivePercentage: 50,
      correctivePercentage: 30,
      predictivePercentage: 20,
      systemCoverage: 2,
      totalTaskCount: 5,
    });
    expect(repo.generatePlan).toHaveBeenCalledWith(
      expect.objectContaining({ lineId: "1", systemCoverage: 2 }),
    );

    await useCases.validatePlan({ planId: "7", observations: "  ok  " });
    expect(repo.validatePlan).toHaveBeenCalledWith({
      planId: "7",
      observations: "ok",
    });

    await useCases.reviewPlan({
      planId: "7",
      decision: "rechazar",
      newGenerationCriteria: "  Más cobertura ",
    });
    expect(repo.reviewPlan).toHaveBeenCalledWith({
      planId: "7",
      decision: "rechazar",
      newGenerationCriteria: "Más cobertura",
    });

    await useCases.assignPlan({
      planId: "7",
      operatorId: "20",
      assignmentDate: "2026-06-15",
    });
    expect(repo.assignPlan).toHaveBeenCalledWith({
      planId: "7",
      operatorId: "20",
      assignmentDate: "2026-06-15",
    });
  });

  it("no llama al repositorio cuando la validación falla", () => {
    const repo = fakeRepo();
    const useCases = createPlanUseCases(repo);
    expect(() =>
      useCases.generatePlan({
        lineId: "1",
        criticality: "medium",
        preventivePercentage: 10,
        correctivePercentage: 10,
        predictivePercentage: 10,
        systemCoverage: 1,
        totalTaskCount: 1,
      }),
    ).toThrow(ValidationError);
    expect(() =>
      useCases.reviewPlan({ planId: "7", decision: "rechazar" }),
    ).toThrow(ValidationError);
    expect(() =>
      useCases.assignPlan({
        planId: "7",
        operatorId: "20",
        assignmentDate: "fecha-mala",
      }),
    ).toThrow(ValidationError);
    expect(repo.generatePlan).not.toHaveBeenCalled();
    expect(repo.reviewPlan).not.toHaveBeenCalled();
    expect(repo.assignPlan).not.toHaveBeenCalled();
  });
});

describe("PlanMapper", () => {
  it("mapea todos los estados y marca asignado si está aprobado con operarios", () => {
    const cases: Array<[PlanDetailAPI["status"], boolean, string]> = [
      ["generated", false, "borrador"],
      ["validated", false, "pendiente-revision"],
      ["rejected", false, "rechazado"],
      ["approved", false, "aprobado"],
      ["approved", true, "asignado"],
      ["in_execution", false, "en-ejecucion"],
      ["completed", true, "completado"],
    ];
    for (const [apiStatus, withAssignments, expected] of cases) {
      const mapped = PlanMapper.toDomain(
        planDetailApi({ status: apiStatus, tasks: [] }),
        [],
        withAssignments ? [assignmentApi()] : [],
      );
      expect(mapped.status).toBe(expected);
    }
    expect(
      PlanMapper.toDomain(planDetailApi({ status: "approved" }), [], null).status,
    ).toBe("aprobado");
  });

  it("usa is_assigned del backend para derivar asignado aunque no pueda leer asignaciones (técnico)", () => {
    expect(
      PlanMapper.toDomain(
        planDetailApi({ status: "approved", is_assigned: true }),
        [],
        null,
      ).status,
    ).toBe("asignado");
    expect(
      PlanMapper.toDomain(
        planDetailApi({ status: "generated", is_assigned: true }),
        [],
        null,
      ).status,
    ).toBe("borrador");
    expect(
      PlanMapper.toDomain(
        planDetailApi({ status: "approved", is_assigned: false }),
        [],
        null,
      ).assignedOperators,
    ).toEqual([]);
  });

  it("toma la intervención más reciente por tarea y asigna responsable solo con un operario", () => {
    const interventions = [
      interventionApi({
        id_task: 100,
        occurred_at: "2026-06-01T10:00:00.000Z",
        result: "partial",
        observations: "Primera",
      }),
      interventionApi({
        id_task: 100,
        occurred_at: "2026-06-03T10:00:00.000Z",
        result: "fulfilled",
        observations: "Última",
      }),
    ];
    const withOne = PlanMapper.toDomain(
      planDetailApi(),
      interventions,
      [assignmentApi({ id_operator: 20, operator_name: "Carlos" })],
    );
    expect(withOne.code).toBe("PM-2026-007");
    expect(withOne.progress).toBe(50);
    expect(withOne.parameters).toEqual({
      preventiveShare: 50,
      correctiveShare: 30,
      predictiveShare: 20,
      systemCoverage: 50,
      totalTasks: 10,
    });
    expect(withOne.tasks[0]).toMatchObject({
      taskId: "100",
      title: "Revisar rodamientos",
      completed: true,
      result: "conforme",
      completedAt: "2026-06-03T10:00:00.000Z",
      assigneeId: "20",
      assigneeName: "Carlos",
    });
    expect(withOne.tasks[1]).toMatchObject({
      taskId: "101",
      completed: false,
      result: null,
      assigneeId: "20",
    });
    expect(withOne.assignedOperators).toEqual([
      { id: "20", name: "Carlos", assignedAt: "2026-06-03T10:00:00.000Z" },
    ]);

    const withTwo = PlanMapper.toDomain(
      planDetailApi(),
      [],
      [
        assignmentApi({ id_operator: 20, operator_name: "Carlos" }),
        assignmentApi({ id_operator: 21, operator_name: "Diana" }),
      ],
    );
    expect(withTwo.tasks.every((task) => task.assigneeId === null)).toBe(true);
  });

  it("ordena revisiones y validaciones de más reciente a más antigua y normaliza nulos", () => {
    const mapped = PlanMapper.toDomain(
      planDetailApi({
        tasks: [],
        revisions: [
          revisionApi({
            id_revision: 1,
            revision_date: "2026-06-01T10:00:00.000Z",
            decision: "request_new_plan",
            observations: null,
            manager_name: "Jefe 1",
          }),
          revisionApi({
            id_revision: 2,
            revision_date: "2026-06-05T10:00:00.000Z",
            decision: "approve",
            observations: "Bien",
            manager_name: "Jefe 2",
          }),
        ],
        validations: [
          validationApi({
            id_validation: 1,
            validation_date: "2026-06-01T10:00:00.000Z",
            observations: null,
          }),
          validationApi({
            id_validation: 2,
            validation_date: "2026-06-04T10:00:00.000Z",
            observations: "Revisado",
            technician_name: "Laura 2",
          }),
        ],
      }),
      [],
      null,
    );
    expect(mapped.reviews.map((review) => review.id)).toEqual(["2", "1"]);
    expect(mapped.reviews[1]).toMatchObject({
      decision: "rechazar",
      observations: "",
      reviewerName: "Jefe 1",
    });
    expect(mapped.reviews[0]).toMatchObject({
      decision: "aprobar",
      observations: "Bien",
    });
    expect(mapped.validations.map((validation) => validation.id)).toEqual([
      "2",
      "1",
    ]);
    expect(mapped.validations[0]).toMatchObject({
      technicianName: "Laura 2",
      observations: "Revisado",
    });
    expect(mapped.validations[1]?.observations).toBe("");
    expect(mapped.progress).toBe(0);
  });

  it("calcula cobertura con total de tareas cero sin dividir por cero", () => {
    const mapped = PlanMapper.toDomain(
      planDetailApi({ system_coverage: 3, total_task_count: 0 }),
      [],
      null,
    );
    expect(mapped.parameters.systemCoverage).toBe(300);
  });
});

function createPlanService(options: {
  summaries?: Array<ReturnType<typeof planSummaryApi>>;
  detail?: PlanDetailAPI;
  interventions?: PlanInterventionAPI[];
  assignments?: PlanAssignmentAPI[] | Error;
  interventionsError?: Error;
  assignmentsError?: Error;
} = {}) {
  const baseDetail = options.detail ?? planDetailApi();
  const baseInterventions = options.interventions ?? [interventionApi()];
  const baseAssignments =
    options.assignments === undefined
      ? [assignmentApi()]
      : options.assignments;
  const http = {
    get: vi.fn(async (url: string) => {
      if (url === "/plans?limit=200") {
        const items = (options.summaries ?? [planSummaryApi()]).map((item) => ({
          ...item,
        }));
        return {
          data: { items, total: items.length, limit: 200, offset: 0 },
        };
      }
      const detailMatch = /^\/plans\/(\d+)$/.exec(url);
      if (detailMatch) {
        return { data: baseDetail };
      }
      const interventionsMatch = /^\/plans\/(\d+)\/interventions$/.exec(url);
      if (interventionsMatch) {
        if (options.interventionsError) throw options.interventionsError;
        return { data: baseInterventions };
      }
      const assignmentsMatch = /^\/plans\/(\d+)\/assignments$/.exec(url);
      if (assignmentsMatch) {
        if (options.assignmentsError) throw options.assignmentsError;
        if (baseAssignments instanceof Error) throw baseAssignments;
        return { data: baseAssignments };
      }
      throw new Error(`GET inesperado ${url}`);
    }),
    post: vi.fn(async (url: string) => {
      if (url === "/plans/generate") {
        return { data: baseDetail };
      }
      if (url.endsWith("/validate")) return { data: baseDetail };
      if (url.endsWith("/review")) return { data: baseDetail };
      if (url.endsWith("/assignments")) return { data: assignmentApi() };
      throw new Error(`POST inesperado ${url}`);
    }),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    getBlob: vi.fn(),
  };
  return { service: new PlanService(http as unknown as HttpClient), http };
}

describe("PlanService", () => {
  it("obtiene todos los planes consultando el detalle de cada resumen", async () => {
    const { service, http } = createPlanService({
      summaries: [planSummaryApi({ id_plan: 7 }), planSummaryApi({ id_plan: 8 })],
    });
    const plans = await service.getAllPlans();
    expect(plans).toHaveLength(2);
    expect(http.get).toHaveBeenCalledWith("/plans/7", true);
    expect(http.get).toHaveBeenCalledWith("/plans/8", true);
    expect(plans[0]?.code).toBe("PM-2026-007");
  });

  it("tolera fallos de intervenciones y asignaciones al obtener detalle", async () => {
    const { service } = createPlanService({
      detail: planDetailApi({ status: "approved" }),
      interventionsError: new Error("sin intervenciones"),
      assignmentsError: new Error("sin asignaciones"),
    });
    const plan = await service.getPlanById("7");
    expect(plan.progress).toBe(0);
    expect(plan.status).toBe("aprobado");
    expect(plan.assignedOperators).toEqual([]);
  });

  it("un técnico ve el plan como asignado con is_assigned aunque /assignments responda 403", async () => {
    const { service } = createPlanService({
      detail: planDetailApi({ status: "approved", is_assigned: true }),
      assignmentsError: new Error("403"),
    });
    const plan = await service.getPlanById("7");
    expect(plan.status).toBe("asignado");
    expect(plan.assignedOperators).toEqual([]);
  });

  it("tolera una API antigua sin is_assigned en el resumen", async () => {
    const legacy = planSummaryApi();
    delete legacy.is_assigned;
    const { service, http } = createPlanService({ detail: planDetailApi() });
    http.get.mockImplementationOnce(async () => ({
      data: { items: [legacy], total: 1, limit: 200, offset: 0 },
    }));
    const plans = await service.getAllPlans();
    expect(plans[0]?.status).toBe("pendiente-revision");
  });

  it("genera plan con todos los campos opcionales y sin ellos", async () => {
    const { service, http } = createPlanService();
    await service.generatePlan({
      lineId: "1",
      criticality: "high",
      preventivePercentage: 40,
      correctivePercentage: 30,
      predictivePercentage: 30,
      systemCoverage: 4,
      totalTaskCount: 8,
      originRevisionId: "3",
      taskIds: ["10", "11"],
      strategy: "proximity",
    });
    expect(http.post).toHaveBeenCalledWith(
      "/plans/generate",
      {
        id_line: 1,
        criticality_level: "high",
        preventive_percentage: 40,
        corrective_percentage: 30,
        predictive_percentage: 30,
        system_coverage: 4,
        total_task_count: 8,
        id_origin_revision: 3,
        task_ids: [10, 11],
        strategy: "proximity",
      },
      true,
    );
    http.post.mockClear();
    await service.generatePlan({
      lineId: "1",
      criticality: "low",
      preventivePercentage: 100,
      correctivePercentage: 0,
      predictivePercentage: 0,
      systemCoverage: 1,
      totalTaskCount: 1,
    });
    expect(http.post).toHaveBeenCalledWith(
      "/plans/generate",
      {
        id_line: 1,
        criticality_level: "low",
        preventive_percentage: 100,
        corrective_percentage: 0,
        predictive_percentage: 0,
        system_coverage: 1,
        total_task_count: 1,
      },
      true,
    );
  });

  it("valida, revisa y asigna usando los contratos de la API y recarga el plan", async () => {
    const { service, http } = createPlanService();
    await service.validatePlan({ planId: "7", observations: "ok" });
    expect(http.post).toHaveBeenCalledWith(
      "/plans/7/validate",
      { observations: "ok" },
      true,
    );

    await service.reviewPlan({
      planId: "7",
      decision: "aprobar",
      observations: "Bien",
    });
    expect(http.post).toHaveBeenCalledWith(
      "/plans/7/review",
      {
        decision: "approve",
        observations: "Bien",
        new_generation_criteria: undefined,
      },
      true,
    );

    await service.reviewPlan({
      planId: "7",
      decision: "rechazar",
      newGenerationCriteria: "Más cobertura",
    });
    expect(http.post).toHaveBeenCalledWith(
      "/plans/7/review",
      {
        decision: "request_new_plan",
        observations: undefined,
        new_generation_criteria: "Más cobertura",
      },
      true,
    );

    await service.assignPlan({
      planId: "7",
      operatorId: "20",
      assignmentDate: "2026-06-15",
    });
    expect(http.post).toHaveBeenCalledWith(
      "/plans/7/assignments",
      { id_operator: 20, assignment_date: "2026-06-15" },
      true,
    );
  });
});

describe("planHooks", () => {
  it("usePlans y usePlan consultan y usePlan queda deshabilitado sin id", async () => {
    vi.spyOn(planUseCases, "getPlans").mockResolvedValue([makePlan()]);
    vi.spyOn(planUseCases, "getPlan").mockResolvedValue(makePlan({ id: "7" }));
    const list = renderHookWithQuery(() => usePlans());
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    expect(list.result.current.data).toEqual([makePlan()]);

    const noId = renderHookWithQuery(() => usePlan(""));
    expect(noId.result.current.fetchStatus).toBe("idle");
    const withId = renderHookWithQuery(() => usePlan("7"), {
      client: list.client,
    });
    await waitFor(() => expect(withId.result.current.isSuccess).toBe(true));
    expect(planUseCases.getPlan).toHaveBeenCalledWith("7");
  });

  it("las mutaciones actualizan la caché del detalle e invalidan planes y dashboard", async () => {
    const plan = makePlan({ id: "7" });
    const generateSpy = vi
      .spyOn(planUseCases, "generatePlan")
      .mockResolvedValue(plan);
    const { result, client } = renderHookWithQuery(() => useGeneratePlan());
    const setData = vi.spyOn(client, "setQueryData");
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await result.current.mutateAsync({
      lineId: "1",
      criticality: "medium",
      preventivePercentage: 50,
      correctivePercentage: 30,
      predictivePercentage: 20,
      systemCoverage: 2,
      totalTaskCount: 5,
    });
    expect(generateSpy).toHaveBeenCalled();
    expect(setData).toHaveBeenCalledWith(planKeys.detail("7"), plan);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["plans"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["dashboard"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["execution"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["reports"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["operators"] });
  });

  it("una mutación fallida no actualiza caché ni invalida", async () => {
    vi.spyOn(planUseCases, "reviewPlan").mockRejectedValueOnce(
      new Error("Fallo de revisión"),
    );
    const { result, client } = renderHookWithQuery(() => useReviewPlan());
    const setData = vi.spyOn(client, "setQueryData");
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await expect(
      result.current.mutateAsync({
        planId: "7",
        decision: "aprobar",
      }),
    ).rejects.toThrow("Fallo de revisión");
    expect(setData).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("cada mutación delega en su caso de uso con el DTO recibido", async () => {
    vi.spyOn(planUseCases, "reviewPlan").mockResolvedValue(makePlan({ id: "7" }));
    const { result } = renderHookWithQuery(() => useReviewPlan());
    await result.current.mutateAsync({
      planId: "7",
      decision: "rechazar",
      newGenerationCriteria: "Más equipos",
    });
    expect(planUseCases.reviewPlan).toHaveBeenCalledWith({
      planId: "7",
      decision: "rechazar",
      newGenerationCriteria: "Más equipos",
    });
  });
});
