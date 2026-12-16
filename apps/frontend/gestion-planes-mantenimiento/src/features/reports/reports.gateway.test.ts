import { describe, expect, it, vi } from "vitest";
import { ReportGateway } from "./infrastructure/services/ReportGateway";
import { ValidationError } from "#/shared/errors/ValidationError";
import type { HttpClient } from "#/shared/http/httpClient";

const summary = (id: number, overrides: Record<string, unknown> = {}) => ({
  id_plan: id,
  creation_date: "2026-06-15T10:00:00.000Z",
  status: "approved",
  criticality_level: "high",
  id_line: 1,
  line_name: "Línea 1",
  id_creator_technician: 10,
  creator_name: "Laura",
  ...overrides,
});

const page = <T,>(items: T[], total = items.length) => ({
  items,
  total,
  limit: 200,
  offset: 0,
});

function createGateway(handler: (url: string) => unknown) {
  const http = {
    get: vi.fn(async (url: string) => ({ data: handler(url) })),
    getBlob: vi.fn(async () => ({
      data: new Blob(["pdf"]),
      headers: {} as Record<string, string>,
      status: 200,
    })),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  };
  return {
    gateway: new ReportGateway(http as unknown as HttpClient),
    http,
  };
}

describe("ReportGateway.getReportPdf", () => {
  it("construye la URL con parámetros, orden y nombre por defecto", async () => {
    const { gateway, http } = createGateway(() => ({}));
    const file = await gateway.getReportPdf({
      kind: "line-plans",
      params: { id_line: "1", id_plan: undefined, vacio: "" },
      sortBy: "id_plan",
      order: "desc",
    });
    expect(http.getBlob).toHaveBeenCalledWith(
      "/reports/line-plans?format=pdf&id_line=1&sort_by=id_plan&order=desc",
      true,
    );
    expect(file.filename).toBe("reporte-planes-de-linea.pdf");

    await gateway.getReportPdf({
      kind: "validated-plans",
      params: { id_technician: "10" },
      sortBy: "validation_date",
    });
    expect(http.getBlob).toHaveBeenLastCalledWith(
      "/reports/validated-plans?format=pdf&id_technician=10&sort_by=validation_date&order=asc",
      true,
    );
  });

  it("mapea todos los tipos de reporte a su slug de archivo por defecto", async () => {
    const { gateway } = createGateway(() => ({}));
    const expected: Array<[Parameters<typeof gateway.getReportPdf>[0]["kind"], string]> = [
      ["line-plans", "reporte-planes-de-linea.pdf"],
      ["top-tasks", "reporte-tareas-mas-ejecutadas.pdf"],
      ["validated-plans", "reporte-planes-validados.pdf"],
      ["operator-performance", "reporte-desempeno-operarios.pdf"],
      ["lines-comparison", "reporte-comparacion-de-lineas.pdf"],
      ["criticality-performance", "reporte-criticidad-y-cumplimiento.pdf"],
      ["top-non-compliance", "reporte-mayor-incumplimiento.pdf"],
      ["reinspection-vs-shift", "reporte-reinspecciones-vs-turno.pdf"],
    ];
    for (const [kind, filename] of expected) {
      const file = await gateway.getReportPdf({ kind });
      expect(file.filename).toBe(filename);
    }
  });

  it("usa el nombre del header Content-Disposition cuando es válido", async () => {
    const cases: Array<[unknown, string]> = [
      ['attachment; filename="plan.pdf"', "plan.pdf"],
      ["attachment; FILENAME=informe", "informe.pdf"],
      ['inline; filename="informe%20final.pdf"', "informe final.pdf"],
      ['inline; filename="informe%20final"', "informe final.pdf"],
      ['attachment; filename="a.pdf"; size=10', "a.pdf"],
      ["attachment; filename=%E0%A4%A", "reporte-planes-de-linea.pdf"],
      ["attachment", "reporte-planes-de-linea.pdf"],
      [undefined, "reporte-planes-de-linea.pdf"],
      [12, "reporte-planes-de-linea.pdf"],
    ];
    for (const [header, expected] of cases) {
      const { gateway, http } = createGateway(() => ({}));
      http.getBlob.mockResolvedValueOnce({
        data: new Blob(["pdf"]),
        headers: header === undefined ? {} : { "content-disposition": header },
      } as never);
      const file = await gateway.getReportPdf({ kind: "line-plans" });
      expect(file.filename).toBe(expected);
    }
  });
});

describe("ReportGateway.fetchReport y consultas", () => {
  const validReport = {
    title: "Reporte",
    generated_at: "2026-06-15T10:00:00.000Z",
    filters: {},
    tables: [],
    chart: null,
  };

  it("envía todos los parámetros del reporte y valida la respuesta", async () => {
    const { gateway, http } = createGateway(() => validReport);
    const report = await gateway.fetchReport("line-plans", {
      id_line: "1",
      id_plan: "7",
      id_technician: "10",
      limit: 100,
      only_final: true,
      sort_by: "status",
      order: "desc",
    });
    expect(report.title).toBe("Reporte");
    expect(http.get).toHaveBeenCalledWith(
      "/reports/line-plans?format=json&id_line=1&id_plan=7&id_technician=10&limit=100&only_final=true&sort_by=status&order=desc",
      true,
    );

    await gateway.fetchReport("top-tasks", { sort_by: "executions" });
    expect(http.get).toHaveBeenLastCalledWith(
      "/reports/top-tasks?format=json&sort_by=executions&order=asc",
      true,
    );
    await gateway.fetchReport("top-tasks", {});
    expect(http.get).toHaveBeenLastCalledWith(
      "/reports/top-tasks?format=json",
      true,
    );
  });

  it("lanza ValidationError si la respuesta no cumple el esquema", async () => {
    const { gateway } = createGateway(() => ({ title: 123 }));
    await expect(gateway.fetchReport("top-tasks", {})).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it("loadLines y resolveLines mapean y aplican respaldo", async () => {
    const { gateway: gateway2, http } = createGateway(() =>
      page([
        { id_line: 1, name: "Línea 1" },
        { id_line: 2, name: "Línea 2" },
      ]),
    );
    expect(await gateway2.loadLines()).toEqual([
      { id: "1", name: "Línea 1" },
      { id: "2", name: "Línea 2" },
    ]);
    expect(http.get).toHaveBeenCalledWith("/lines?limit=200", true);
    expect(await gateway2.resolveLines(undefined)).toHaveLength(2);
    expect(await gateway2.resolveLines("2")).toEqual([
      { id: "2", name: "Línea 2" },
    ]);
    expect(await gateway2.resolveLines("9")).toEqual([
      { id: "9", name: "9" },
    ]);
  });

  it("toLoadedPlan normaliza estado y resuelve nombre de línea", async () => {
    const { gateway } = createGateway(() => ({}));
    const loaded = gateway.toLoadedPlan(summary(7, { status: "IN_EXECUTION" }), new Map([["1", "Línea resuelta"]]));
    expect(loaded).toEqual({
      id: "7",
      lineId: "1",
      lineName: "Línea resuelta",
      createdAt: new Date("2026-06-15T10:00:00.000Z"),
      createdByName: "Laura",
      status: "in_execution",
      code: loaded.code,
    });
    expect(loaded.code).toMatch(/^PM-2026-007$/);
    const fallback = gateway.toLoadedPlan(summary(8, { creator_name: "" }));
    expect(fallback.lineName).toBe("Línea 1");
    expect(fallback.createdByName).toBe("—");
  });

  it("loadAllPlanSummaries pagina hasta completar el total", async () => {
    const pages: Record<number, unknown> = {
      0: page([summary(1), summary(2)], 3),
      2: page([summary(3)], 3),
    };
    const { gateway, http } = createGateway((url) => {
      const offset = Number(new URL(url, "http://x").searchParams.get("offset"));
      const next = pages[offset];
      if (!next) throw new Error("sin página");
      return next;
    });
    const items = await gateway.loadAllPlanSummaries();
    expect(items.map((item) => item.id_plan)).toEqual([1, 2, 3]);
    expect(http.get).toHaveBeenNthCalledWith(
      1,
      "/plans?limit=200&offset=0",
      true,
    );
    expect(http.get).toHaveBeenNthCalledWith(
      2,
      "/plans?limit=200&offset=2",
      true,
    );
  });

  it("loadPlanInfoMap construye el mapa y tolera fallos", async () => {
    const { gateway } = createGateway(() => page([summary(7)]));
    const map = await gateway.loadPlanInfoMap();
    expect(map.get("7")).toMatchObject({
      id: "7",
      code: "PM-2026-007",
      status: "aprobado",
      criticality: "high",
    });
    const failing = createGateway(() => {
      throw new Error("sin acceso");
    });
    expect((await failing.gateway.loadPlanInfoMap()).size).toBe(0);
  });

  it("loadPlanDetails y loadPlanInterventions omiten fallos por plan", async () => {
    const { gateway, http } = createGateway((url) => {
      if (url === "/plans/1") {
        return {
          ...summary(1),
          tasks: [],
          validations: [],
        };
      }
      if (url === "/plans/2") throw new Error("sin plan");
      if (url === "/plans/1/interventions") {
        return [
          {
            id_intervention: 1,
            occurred_at: "2026-06-15T10:00:00.000Z",
            result: "fulfilled",
            observations: null,
            id_plan: 1,
            id_task: 100,
            task_description: "Tarea",
            id_operator: 20,
            operator_name: "Carlos",
          },
        ];
      }
      if (url === "/plans/2/interventions") throw new Error("sin intervenciones");
      throw new Error(`URL inesperada ${url}`);
    });
    const details = await gateway.loadPlanDetails(["1", "2"]);
    expect([...details.keys()]).toEqual(["1"]);
    expect(http.get).toHaveBeenCalledWith("/plans/1", true);
    const interventions = await gateway.loadPlanInterventions(["1", "2"]);
    expect(interventions.get("1")).toHaveLength(1);
    expect(interventions.has("2")).toBe(false);
  });

  it("carga asignaciones, operarios de línea, turnos y reinspecciones con tolerancia", async () => {
    const { gateway, http } = createGateway((url) => {
      if (url === "/plans/1/assignments") {
        return [
          {
            id_operator: 20,
            operator_name: "Carlos",
            assignment_date: "2026-06-15T10:00:00.000Z",
            id_plan: 1,
          },
        ];
      }
      if (url === "/plans/2/assignments") throw new Error("sin permiso");
      if (url === "/lines/1/operators") {
        return [
          {
            id_operator: 20,
            id_user: 100,
            name: "Carlos",
            shift: "morning",
            is_active: true,
          },
        ];
      }
      if (url === "/lines/2/operators") throw new Error("sin permiso");
      if (url === "/users?occupation=operator&limit=200&offset=0") {
        return page([
          { id_operator: 20, shift: "morning" },
          { id_operator: null, shift: "night" },
          { id_operator: 21, shift: "otro" },
          { id_operator: 22, shift: null },
        ]);
      }
      if (url === "/reinspections?limit=200&offset=0") {
        return page([
          {
            id_reinspection: 500,
            request_date: "2026-06-15T10:00:00.000Z",
            id_plan: 1,
            id_task: 100,
            id_operator: 20,
            operator_name: "Carlos",
          },
        ]);
      }
      throw new Error(`URL inesperada ${url}`);
    });
    const assignments = await gateway.loadPlanAssignments("1");
    expect(assignments).toHaveLength(1);
    expect(await gateway.loadPlanAssignments("2")).toEqual([]);
    const operators = await gateway.loadLineOperators("1");
    expect(operators).toHaveLength(1);
    expect(await gateway.loadLineOperators("2")).toEqual([]);
    const shifts = await gateway.loadOperatorShifts();
    expect(shifts).toEqual(new Map([["20", "morning"]]));
    expect(http.get).toHaveBeenCalledWith(
      "/users?occupation=operator&limit=200&offset=0",
      true,
    );
    const reinspections = await gateway.loadAllReinspections();
    expect(reinspections).toHaveLength(1);
    expect(http.get).toHaveBeenCalledWith(
      "/reinspections?limit=200&offset=0",
      true,
    );
  });

  it("tolera fallos de turnos y reinspecciones", async () => {
    const { gateway } = createGateway(() => {
      throw new Error("sin permiso");
    });
    expect((await gateway.loadOperatorShifts()).size).toBe(0);
    expect(await gateway.loadAllReinspections()).toEqual([]);
  });

  it("loadTechnicians deduplica, ordena por nombre y usa nombre de respaldo", async () => {
    const { gateway, http } = createGateway((url) => {
      if (url === "/users?occupation=technician&limit=200&offset=0") {
        return page([
          {
            id_user: 1,
            name: "Pedro",
            occupation: "technician",
            is_active: true,
            id_technician: 11,
          },
          {
            id_user: 2,
            name: "   ",
            occupation: "technician",
            is_active: true,
            id_technician: 12,
          },
          {
            id_user: 3,
            name: "Ana",
            occupation: "technician",
            is_active: true,
            id_technician: 10,
          },
          {
            id_user: 4,
            name: "Sin id",
            occupation: "technician",
            is_active: true,
            id_technician: null,
          },
          {
            id_user: 5,
            name: "Ana duplicada",
            occupation: "technician",
            is_active: true,
            id_technician: 10,
          },
        ]);
      }
      throw new Error("URL inesperada");
    });
    const technicians = await gateway.loadTechnicians();
    expect(technicians).toEqual([
      { id: "10", name: "Ana duplicada" },
      { id: "11", name: "Pedro" },
      { id: "12", name: "Técnico #12" },
    ]);
    expect(http.get).toHaveBeenCalledWith(
      "/users?occupation=technician&limit=200&offset=0",
      true,
    );
  });
});
