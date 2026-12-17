import { describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { DashboardMapper } from "./infrastructure/mappers/DashboardMapper";
import type {
  DashboardInterventionAPI,
  DashboardLineAPI,
  DashboardPlanAPI,
} from "./infrastructure/schemas/dashboardApi.schema";
import { DashboardService } from "./infrastructure/services/DashboardService";
import { createDashboardUseCases } from "./application/dashboardUseCases";
import type { HttpClient } from "#/shared/http/httpClient";

const plan = (
  overrides: Partial<DashboardPlanAPI> = {},
): DashboardPlanAPI => ({
  id_plan: 7,
  creation_date: "2026-06-10T10:00:00.000Z",
  status: "approved",
  criticality_level: "medium",
  preventive_percentage: 50,
  corrective_percentage: 30,
  predictive_percentage: 20,
  system_coverage: 5,
  total_task_count: 5,
  id_line: 1,
  line_name: "Línea 1",
  id_creator_technician: 10,
  creator_name: "Laura",
  id_origin_revision: null,
  ...overrides,
});

const equipment = (
  id: number,
  status: DashboardLineAPI["equipment"][number]["operational_status"] = "operational",
  statusDate = "2026-06-10T10:00:00.000Z",
) => ({
  id_equipment: id,
  name: `Equipo ${id}`,
  description: null,
  operational_status: status,
  status_date: statusDate,
});

const line = (overrides: Partial<DashboardLineAPI> = {}): DashboardLineAPI => ({
  id_line: 1,
  name: "Línea 1",
  production_process: "Envasado",
  equipment: [equipment(10), equipment(11, "faulty")],
  ...overrides,
});

const intervention = (
  overrides: Partial<DashboardInterventionAPI> = {},
): DashboardInterventionAPI => ({
  id_intervention: 1,
  occurred_at: "2026-06-15T10:00:00.000Z",
  result: "fulfilled",
  observations: null,
  id_plan: 7,
  id_task: 100,
  task_description: "Revisar rodamientos",
  id_operator: 20,
  operator_name: "Carlos",
  ...overrides,
});

const NOW = new Date(2026, 5, 15, 12, 0, 0);

function localIso(year: number, month: number, day: number, hour = 10) {
  return new Date(year, month, day, hour).toISOString();
}

describe("DashboardMapper", () => {
  it("calcula KPIs, cumplimiento global y totales sin datos", () => {
    const summary = DashboardMapper.toDomain({
      plans: [
        plan({ id_plan: 1, status: "approved" }),
        plan({ id_plan: 2, status: "in_execution" }),
        plan({ id_plan: 3, status: "in_execution" }),
        plan({ id_plan: 4, status: "validated" }),
        plan({ id_plan: 5, status: "completed" }),
      ],
      lines: [line(), line({ id_line: 2, name: "Línea 2", equipment: [equipment(10), equipment(12, "stopped")] })],
      interventions: new Map([
        [
          1,
          [
            intervention({ id_task: 100, result: "fulfilled" }),
            intervention({ id_intervention: 2, id_task: 101, result: "partial" }),
          ],
        ],
        [5, [intervention({ id_intervention: 3, id_plan: 5, result: "unfulfilled" })]],
      ]),
      openReinspections: 2,
      totalTasks: 15,
      now: NOW,
    });
    expect(summary).toMatchObject({
      activePlans: 3,
      pendingReview: 1,
      inExecution: 2,
      compliance: 33,
      openReinspections: 2,
      totalTasks: 15,
      totalEquipment: 3,
      equipmentAtRisk: 2,
    });

    const empty = DashboardMapper.toDomain({
      plans: [],
      lines: [],
      interventions: new Map(),
      openReinspections: 0,
      totalTasks: null,
      now: NOW,
    });
    expect(empty).toMatchObject({
      activePlans: 0,
      pendingReview: 0,
      inExecution: 0,
      compliance: 0,
      equipmentAtRisk: 0,
      totalTasks: null,
      totalEquipment: 0,
      priorityPlans: [],
      equipmentAlerts: [],
      recentInterventions: [],
      lines: [],
    });
    expect(empty.pipeline.every((item) => item.value === 0)).toBe(true);
    expect(empty.activity).toHaveLength(7);
    expect(empty.activity.every((point) => point.value === 0)).toBe(true);
  });

  it("deduplica equipos, ordena alertas por fecha descendente y limita a 6", () => {
    const lines = [
      line({
        id_line: 1,
        name: "Línea 1",
        equipment: [
          equipment(1, "stopped", "2026-06-10T10:00:00Z"),
          equipment(2, "operational", "2026-06-15T10:00:00Z"),
          equipment(3, "faulty", "2026-06-12T10:00:00Z"),
          equipment(9, "operational", "2026-06-10T10:00:00Z"),
        ],
      }),
      line({
        id_line: 2,
        name: "Línea 2",
        equipment: [
          // id 1 repetido: gana la primera aparición (Línea 1)
          equipment(1, "stopped", "2026-06-01T10:00:00Z"),
          equipment(4, "under_maintenance", "2026-06-13T10:00:00Z"),
          equipment(5, "faulty", "2026-06-14T10:00:00Z"),
          equipment(6, "stopped", "2026-06-11T10:00:00Z"),
          equipment(7, "faulty", "2026-06-09T10:00:00Z"),
        ],
      }),
    ];
    const summary = DashboardMapper.toDomain({
      plans: [],
      lines,
      interventions: new Map(),
      openReinspections: 0,
      totalTasks: 0,
      now: NOW,
    });
    expect(summary.totalEquipment).toBe(8);
    expect(summary.equipmentAtRisk).toBe(6);
    expect(summary.equipmentAlerts.map((item) => item.id)).toEqual([
      "5",
      "4",
      "3",
      "6",
      "1",
      "7",
    ]);
    const first = summary.equipmentAlerts.find((item) => item.id === "1")!;
    expect(first).toMatchObject({
      name: "Equipo 1",
      lineName: "Línea 1",
      status: "stoped",
      code: null,
    });
    expect(
      summary.equipmentAlerts.find((item) => item.id === "4")?.status,
    ).toBe("in-risk");
  });

  it("construye pipeline en orden con etiquetas, conteos y colores", () => {
    const summary = DashboardMapper.toDomain({
      plans: [
        plan({ id_plan: 1, status: "generated" }),
        plan({ id_plan: 2, status: "validated" }),
        plan({ id_plan: 3, status: "validated" }),
        plan({ id_plan: 4, status: "approved" }),
        plan({ id_plan: 5, status: "in_execution" }),
        plan({ id_plan: 6, status: "completed" }),
        plan({ id_plan: 7, status: "rejected" }),
      ],
      lines: [],
      interventions: new Map(),
      openReinspections: 0,
      totalTasks: 0,
      now: NOW,
    });
    expect(summary.pipeline).toEqual([
      { label: "Borrador", value: 1, color: "var(--text-muted)" },
      { label: "Pendiente de revisión", value: 2, color: "var(--warning)" },
      { label: "Aprobado", value: 1, color: "var(--success)" },
      { label: "En ejecución", value: 1, color: "var(--primary)" },
      { label: "Completado", value: 1, color: "var(--success)" },
      { label: "Rechazado", value: 1, color: "var(--danger)" },
    ]);
  });

  it("prioriza planes por estado y fecha, limita a 5 y calcula avance", () => {
    const plans = [
      plan({
        id_plan: 1,
        status: "in_execution",
        creation_date: localIso(2026, 5, 10),
        total_task_count: 4,
      }),
      plan({
        id_plan: 2,
        status: "validated",
        creation_date: localIso(2026, 5, 1),
        total_task_count: 4,
      }),
      plan({
        id_plan: 3,
        status: "validated",
        creation_date: localIso(2026, 5, 5),
        total_task_count: 4,
      }),
      plan({
        id_plan: 4,
        status: "approved",
        creation_date: localIso(2026, 5, 12),
        total_task_count: 0,
      }),
      plan({
        id_plan: 5,
        status: "approved",
        creation_date: localIso(2026, 5, 2),
        total_task_count: 3,
      }),
      plan({
        id_plan: 6,
        status: "approved",
        creation_date: localIso(2026, 5, 3),
        total_task_count: 2,
      }),
      plan({ id_plan: 7, status: "rejected" }),
      plan({ id_plan: 8, status: "completed", total_task_count: 5 }),
      plan({ id_plan: 9, status: "generated" }),
    ];
    const interventions = new Map([
      [
        1,
        [
          intervention({ id_plan: 1, id_task: 100, occurred_at: localIso(2026, 5, 15) }),
          intervention({ id_intervention: 2, id_plan: 1, id_task: 100, occurred_at: localIso(2026, 5, 15) }),
          intervention({ id_intervention: 3, id_plan: 1, id_task: 101, occurred_at: localIso(2026, 5, 15) }),
          intervention({ id_intervention: 4, id_plan: 1, id_task: 102, occurred_at: localIso(2026, 5, 15) }),
          intervention({ id_intervention: 5, id_plan: 1, id_task: 103, occurred_at: localIso(2026, 5, 15) }),
          intervention({ id_intervention: 6, id_plan: 1, id_task: 104, occurred_at: localIso(2026, 5, 15) }),
        ],
      ],
      [5, [intervention({ id_plan: 5, id_task: 1 })]],
    ]);
    const summary = DashboardMapper.toDomain({
      plans,
      lines: [],
      interventions,
      openReinspections: 0,
      totalTasks: 0,
      now: NOW,
    });
    expect(summary.priorityPlans.map((item) => item.id)).toEqual([
      "3",
      "2",
      "4",
      "6",
      "5",
    ]);
    const first = summary.priorityPlans[0]!;
    expect(first).toMatchObject({
      code: "PM-2026-003",
      lineName: "Línea 1",
      statusLabel: "Pendiente de revisión",
      statusTone: "warning",
      tasksCount: 4,
      progress: 0,
    });
    const zeroTask = summary.priorityPlans.find((item) => item.id === "4")!;
    expect(zeroTask.progress).toBe(0);
    expect(summary.priorityPlans.find((item) => item.id === "5")?.progress).toBe(
      33,
    );
    const inExecution = DashboardMapper.toDomain({
      plans: [plan({ id_plan: 1, status: "in_execution", total_task_count: 4 })],
      lines: [],
      interventions,
      openReinspections: 0,
      totalTasks: 0,
      now: NOW,
    }).priorityPlans[0]!;
    // 4 tareas distintas con intervención de 4 totales => 100 aunque haya 6 intervenciones
    expect(inExecution.progress).toBe(100);
  });

  it("calcula actividad de 7 días, intervenciones recientes y estado por línea", () => {
    const now = new Date(2026, 5, 15, 12, 0, 0);
    const interventions = new Map([
      [
        7,
        [
          intervention({
            id_intervention: 1,
            occurred_at: localIso(2026, 5, 15),
            result: "fulfilled",
            id_task: 1,
          }),
          intervention({
            id_intervention: 2,
            occurred_at: localIso(2026, 5, 15, 11),
            result: "partial",
            id_task: 2,
          }),
          intervention({
            id_intervention: 3,
            occurred_at: localIso(2026, 5, 10),
            result: "unfulfilled",
            id_task: 3,
          }),
          intervention({
            id_intervention: 4,
            occurred_at: localIso(2026, 5, 1),
            result: "fulfilled",
            id_task: 4,
          }),
        ],
      ],
      [
        99,
        [
          intervention({
            id_intervention: 5,
            id_plan: 99,
            occurred_at: localIso(2026, 5, 14),
            result: "partial",
            task_description: "Tarea de plan desconocido",
          }),
        ],
      ],
    ]);
    const summary = DashboardMapper.toDomain({
      plans: [
        plan({ id_plan: 7, id_line: 1, status: "in_execution" }),
        plan({ id_plan: 8, id_line: 2, status: "approved" }),
        plan({ id_plan: 9, id_line: 2, status: "generated" }),
      ],
      lines: [line({ id_line: 1, name: "Línea 1" }), line({ id_line: 2, name: "Línea 2", equipment: [equipment(20)] })],
      interventions,
      openReinspections: 0,
      totalTasks: 0,
      now,
    });

    expect(summary.activity).toHaveLength(7);
    expect(summary.activity.at(-1)?.value).toBe(2);
    expect(summary.activity[1]?.value).toBe(1);
    expect(summary.activity[5]?.value).toBe(1);
    // 1 junio queda fuera de la ventana de 7 días (9-15 junio)
    expect(summary.activity.reduce((sum, point) => sum + point.value, 0)).toBe(4);

    expect(summary.recentInterventions).toHaveLength(5);
    expect(summary.recentInterventions[0]).toMatchObject({
      id: "2",
      planCode: "PM-2026-007",
      taskTitle: "Revisar rodamientos",
      result: "con-observaciones",
      operatorName: "Carlos",
    });
    const unknownPlan = summary.recentInterventions.find((item) => item.id === "5");
    expect(unknownPlan?.planCode).toBe("PM-99");
    expect(unknownPlan?.result).toBe("con-observaciones");

    expect(summary.lines).toEqual([
      {
        id: "1",
        name: "Línea 1",
        equipmentCount: 2,
        atRisk: 1,
        activePlans: 1,
        compliance: 50,
      },
      {
        id: "2",
        name: "Línea 2",
        equipmentCount: 1,
        atRisk: 0,
        activePlans: 1,
        compliance: 0,
      },
    ]);
  });

  it("limita intervenciones recientes a 6 y planes prioritarios a 5 sin mutar la entrada", () => {
    const plans = Array.from({ length: 8 }, (_, index) =>
      plan({ id_plan: index + 1, status: "approved", creation_date: localIso(2026, 5, index + 1) }),
    );
    const manyInterventions = Array.from({ length: 9 }, (_, index) =>
      intervention({
        id_intervention: index + 1,
        occurred_at: localIso(2026, 5, index + 1),
      }),
    );
    const interventions = new Map([[1, manyInterventions]]);
    const plansCopy = structuredClone(plans);
    const interventionsCopy = structuredClone(manyInterventions);
    const summary = DashboardMapper.toDomain({
      plans,
      lines: [],
      interventions,
      openReinspections: 0,
      totalTasks: 0,
      now: NOW,
    });
    expect(summary.recentInterventions).toHaveLength(6);
    expect(summary.recentInterventions.map((item) => item.id)).toEqual([
      "9",
      "8",
      "7",
      "6",
      "5",
      "4",
    ]);
    expect(summary.priorityPlans).toHaveLength(5);
    expect(plans).toEqual(plansCopy);
    expect(manyInterventions).toEqual(interventionsCopy);
  });

  it("propiedades: porcentajes siempre entre 0 y 100 y pipeline conserva el total de planes", () => {
    const statusArb = fc.constantFrom(
      "generated" as const,
      "validated" as const,
      "approved" as const,
      "rejected" as const,
      "in_execution" as const,
      "completed" as const,
    );
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.integer({ min: 1, max: 1000 }),
            status: statusArb,
            total: fc.integer({ min: 0, max: 50 }),
            interventions: fc.array(fc.integer({ min: 1, max: 60 }), { maxLength: 20 }),
          }),
          { maxLength: 15 },
        ),
        (items) => {
          const plans = items.map((item, index) =>
            plan({
              id_plan: item.id + index,
              status: item.status,
              total_task_count: item.total,
            }),
          );
          const map = new Map(
            items.map((item, index) => [
              item.id + index,
              item.interventions.map((task, i) =>
                intervention({
                  id_intervention: i + 1,
                  id_plan: item.id + index,
                  id_task: task,
                  result: i % 3 === 0 ? "fulfilled" : "partial",
                }),
              ),
            ]),
          );
          const summary = DashboardMapper.toDomain({
            plans,
            lines: [],
            interventions: map,
            openReinspections: 0,
            totalTasks: 0,
            now: NOW,
          });
          expect(summary.compliance).toBeGreaterThanOrEqual(0);
          expect(summary.compliance).toBeLessThanOrEqual(100);
          expect(summary.activePlans).toBeLessThanOrEqual(plans.length);
          expect(
            summary.pipeline.reduce((sum, item) => sum + item.value, 0),
          ).toBe(plans.length);
          for (const item of summary.priorityPlans) {
            expect(item.progress).toBeGreaterThanOrEqual(0);
            expect(item.progress).toBeLessThanOrEqual(100);
          }
        },
      ),
      { numRuns: 40 },
    );
  });
});

describe("casos de uso de dashboard", () => {
  it("delega el resumen con el alcance recibido", async () => {
    const repository = {
      getSummary: vi.fn(async () => {
        throw new Error("no usado");
      }),
    };
    const useCases = createDashboardUseCases(repository);
    const scope = { role: "admin" as const, lineIds: ["1"] };
    await expect(useCases.getSummary(scope)).rejects.toThrow("no usado");
    expect(repository.getSummary).toHaveBeenCalledWith(scope);
  });
});

function fakeHttp() {
  return {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    getBlob: vi.fn(),
  };
}

interface DashboardBackend {
  planSummaries?: DashboardPlanAPI[];
  operatorGroups?: Array<{
    line: { id_line: number };
    plans: Array<{ plan: DashboardPlanAPI }>;
  }>;
  lines?: DashboardLineAPI[];
  openReinspections?: { total?: number; error?: Error };
  interventions?: Record<number, DashboardInterventionAPI[]>;
  interventionErrorFor?: number[];
  tasksTotalByLine?: Record<number, number>;
  taskErrorForLine?: number[];
  authorizations?: Array<{ id_line: number }>;
  authorizationsError?: boolean;
  plansError?: Error;
  linesError?: Error;
  failTotalTasksOnLines?: boolean;
}

const richLine = (id: number, name: string, equipmentList = [equipment(10)]): DashboardLineAPI => ({
  id_line: id,
  name,
  production_process: "Proceso",
  equipment: equipmentList,
});

function createDashboardService(backend: DashboardBackend = {}) {
  const http = fakeHttp();
  let linesCalls = 0;
  http.get.mockImplementation(async (url: string) => {
    const page = <T,>(items: T[], total = items.length) => ({
      items,
      total,
      limit: 200,
      offset: 0,
    });
    if (url === "/operators/me/plans") {
      if (backend.plansError) throw backend.plansError;
      return { data: backend.operatorGroups ?? [] };
    }
    if (url === "/plans?limit=200") {
      if (backend.plansError) throw backend.plansError;
      return { data: page(backend.planSummaries ?? []) };
    }
    if (url === "/lines?limit=200") {
      linesCalls += 1;
      if (backend.linesError) throw backend.linesError;
      if (backend.failTotalTasksOnLines && linesCalls > 1) {
        throw new Error("sin acceso a líneas para tareas");
      }
      return { data: page(backend.lines ?? []) };
    }
    if (url === "/reinspections?status=pending&limit=1") {
      if (backend.openReinspections?.error) throw backend.openReinspections.error;
      return {
        data: {
          items: [],
          total: backend.openReinspections?.total ?? 0,
          limit: 1,
          offset: 0,
        },
      };
    }
    if (url === "/technicians/me/authorizations") {
      if (backend.authorizationsError) throw new Error("sin permiso");
      return { data: backend.authorizations ?? [] };
    }
    const lineTasks = /^\/lines\/(\d+)\/tasks\?limit=1$/.exec(url);
    if (lineTasks) {
      const id = Number(lineTasks[1]);
      if (backend.taskErrorForLine?.includes(id)) {
        throw new Error("sin tareas de línea");
      }
      return {
        data: {
          items: [],
          total: backend.tasksTotalByLine?.[id] ?? 0,
          limit: 1,
          offset: 0,
        },
      };
    }
    const planInterventions = /^\/plans\/(\d+)\/interventions$/.exec(url);
    if (planInterventions) {
      const id = Number(planInterventions[1]);
      if (backend.interventionErrorFor?.includes(id)) {
        throw new Error("sin intervenciones");
      }
      return { data: backend.interventions?.[id] ?? [] };
    }
    throw new Error(`GET inesperado ${url}`);
  });
  return { service: new DashboardService(http as unknown as HttpClient), http };
}

describe("DashboardService", () => {
  it("para operario usa /operators/me/plans, no pide tareas y calcula con los datos", async () => {
    const planA = plan({ id_plan: 7, status: "in_execution", id_line: 1 });
    const planB = plan({ id_plan: 7, status: "in_execution", id_line: 1 });
    const planC = plan({ id_plan: 8, status: "rejected", id_line: 1 });
    const { service, http } = createDashboardService({
      operatorGroups: [
        {
          line: { id_line: 1 },
          plans: [{ plan: planA }, { plan: planB }],
        },
        { line: { id_line: 2 }, plans: [{ plan: planC }] },
      ],
      lines: [
        richLine(1, "Línea 1", [
          equipment(10, "operational"),
          equipment(11, "stopped"),
        ]),
      ],
      openReinspections: { total: 3 },
      interventions: {
        7: [intervention({ id_plan: 7, result: "fulfilled" })],
        8: [intervention({ id_plan: 8, result: "unfulfilled" })],
      },
    });
    const summary = await service.getSummary({
      role: "operator",
      lineIds: ["1"],
      operatorId: "20",
    });
    expect(http.get).toHaveBeenCalledWith("/operators/me/plans", true);
    expect(
      http.get.mock.calls.some(([url]) => String(url).startsWith("/plans?")),
    ).toBe(false);
    expect(
      http.get.mock.calls.some(([url]) => String(url).includes("/tasks")),
    ).toBe(false);
    expect(http.get).toHaveBeenCalledWith("/reinspections?status=pending&limit=1", true);
    expect(http.get).toHaveBeenCalledWith("/plans/7/interventions", true);
    expect(
      http.get.mock.calls.some(([url]) => String(url) === "/plans/8/interventions"),
    ).toBe(false);
    expect(summary).toMatchObject({
      totalTasks: null,
      activePlans: 1,
      openReinspections: 3,
      equipmentAtRisk: 1,
      compliance: 100,
    });
  });

  it("para admin suma tareas por línea, tolera fallos por línea y de reinspecciones", async () => {
    const plans = [
      plan({ id_plan: 7, status: "approved", creation_date: localIso(2026, 5, 1) }),
      plan({ id_plan: 8, status: "validated", creation_date: localIso(2026, 5, 5) }),
      plan({ id_plan: 9, status: "completed", creation_date: localIso(2026, 5, 3) }),
      plan({ id_plan: 10, status: "in_execution", creation_date: localIso(2026, 5, 2) }),
      plan({ id_plan: 11, status: "rejected" }),
    ];
    const { service, http } = createDashboardService({
      planSummaries: plans,
      lines: [richLine(1, "L1"), richLine(2, "L2"), richLine(3, "L3")],
      openReinspections: { error: new Error("sin permiso") },
      tasksTotalByLine: { 1: 3, 2: 5, 3: 7 },
      taskErrorForLine: [2],
      interventions: {
        7: [intervention({ id_plan: 7, result: "fulfilled" })],
        9: [intervention({ id_plan: 9, result: "partial" })],
        10: [intervention({ id_plan: 10, result: "fulfilled" })],
        8: [intervention({ id_plan: 8, result: "fulfilled" })],
      },
      interventionErrorFor: [9],
    });
    const summary = await service.getSummary({ role: "admin", lineIds: ["1", "2", "3"] });
    expect(summary.totalTasks).toBe(10);
    expect(summary.openReinspections).toBe(0);
    // Se consultan intervenciones de planes en estados con ejecución, más recientes primero (máx 30)
    const interventionUrls = http.get.mock.calls
      .map(([url]) => String(url))
      .filter((url) => url.endsWith("/interventions"));
    expect(interventionUrls).toEqual([
      "/plans/9/interventions",
      "/plans/10/interventions",
      "/plans/7/interventions",
    ]);
    expect(
      http.get.mock.calls.some(([url]) => String(url) === "/plans/8/interventions"),
    ).toBe(false);
    expect(summary.compliance).toBe(100);
  });

  it("para técnico filtra tareas por líneas autorizadas y tolera fallo de autorizaciones", async () => {
    const plans = [plan({ id_plan: 7, status: "approved" })];
    const backend: DashboardBackend = {
      planSummaries: plans,
      lines: [richLine(1, "L1"), richLine(2, "L2")],
      openReinspections: { total: 1 },
      tasksTotalByLine: { 1: 4, 2: 9 },
      authorizations: [{ id_line: 1 }],
    };
    const first = createDashboardService(backend);
    const summary = await first.service.getSummary({
      role: "technician",
      lineIds: ["1"],
    });
    expect(summary.totalTasks).toBe(4);
    // El panel acota las líneas al alcance del técnico (no muestra L2, ajena a sus líneas).
    expect(summary.lines.map((line) => line.name)).toEqual(["L1"]);
    expect(
      first.http.get.mock.calls.some(([url]) => String(url) === "/lines/2/tasks?limit=1"),
    ).toBe(false);
    expect(first.http.get).toHaveBeenCalledWith("/technicians/me/authorizations", true);

    const second = createDashboardService({
      ...backend,
      authorizationsError: true,
    });
    const fallback = await second.service.getSummary({
      role: "technician",
      lineIds: ["1"],
    });
    expect(fallback.totalTasks).toBe(13);
  });

  it("devuelve totalTasks null si falla la carga general de tareas", async () => {
    const { service } = createDashboardService({
      planSummaries: [],
      lines: [],
      failTotalTasksOnLines: true,
    });
    const summary = await service.getSummary({ role: "admin", lineIds: [] });
    expect(summary.totalTasks).toBeNull();
  });

  it("propaga errores al cargar planes o líneas en roles no operarios", async () => {
    const plansFailure = createDashboardService({
      plansError: new Error("planes caídos"),
    });
    await expect(
      plansFailure.service.getSummary({ role: "admin", lineIds: [] }),
    ).rejects.toThrow("planes caídos");

    const linesFailure = createDashboardService({
      linesError: new Error("líneas caídas"),
    });
    await expect(
      linesFailure.service.getSummary({ role: "admin", lineIds: [] }),
    ).rejects.toThrow("líneas caídas");
  });

  it("tolera fallo de todas las intervenciones de planes", async () => {
    const { service } = createDashboardService({
      planSummaries: [plan({ id_plan: 7, status: "approved" })],
      lines: [richLine(1, "L1")],
      interventionErrorFor: [7],
    });
    const summary = await service.getSummary({ role: "admin", lineIds: ["1"] });
    expect(summary.recentInterventions).toEqual([]);
    expect(summary.compliance).toBe(0);
  });
});
