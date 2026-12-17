import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ShiftMapper,
  isShiftId,
  type ShiftOperatorRecord,
} from "./infrastructure/mappers/ShiftAPI";
import { ShiftService } from "./infrastructure/services/ShiftService";
import { createShiftUseCases } from "./application/shiftUseCases";
import { ShiftDetailModal } from "./presentation/components/ShiftDetailModal";
import { ShiftsPage } from "./presentation/pages/ShiftsPage";
import { shiftUseCases } from "./composition";
import { useShifts } from "./presentation/hooks/useShifts";
import { renderHookWithQuery, renderWithProviders } from "#/test/render";
import { AppError } from "#/shared/errors/AppError";
import { makeShift } from "#/test/factories";
import type { HttpClient } from "#/shared/http/httpClient";

function makeMetrics(
  overrides: Partial<{
    compliance: number;
    activePlanIds: number[];
    reinspections: number;
  }> = {},
) {
  return {
    compliance: 0,
    activePlanIds: [],
    reinspections: 0,
    ...overrides,
  };
}

describe("isShiftId", () => {
  it("reconoce solo los tres turnos válidos", () => {
    expect(isShiftId("morning")).toBe(true);
    expect(isShiftId("afternoon")).toBe(true);
    expect(isShiftId("night")).toBe(true);
    expect(isShiftId("evening")).toBe(false);
    expect(isShiftId(null)).toBe(false);
    expect(isShiftId(3)).toBe(false);
  });
});

describe("ShiftMapper", () => {
  it("agrupa operarios por turno, ordena por nombre y calcula métricas agregadas", () => {
    const records: ShiftOperatorRecord[] = [
      { id: "20", name: "Carlos", shift: "morning", lineNames: ["Línea 1"] },
      { id: "21", name: "Ana", shift: "morning", lineNames: ["Línea 1", "Línea 2"] },
      { id: "22", name: "Diana", shift: "night", lineNames: ["Línea 2"] },
    ];
    const metrics = new Map([
      [
        "20",
        makeMetrics({ compliance: 75, activePlanIds: [1, 2], reinspections: 2 }),
      ],
      ["21", makeMetrics({ compliance: 95, activePlanIds: [2, 3], reinspections: 1 })],
      ["22", makeMetrics({})],
    ]);
    const shifts = ShiftMapper.fromRecords(records, metrics);
    expect(shifts.map((shift) => shift.id)).toEqual(["morning", "night"]);
    const morning = shifts[0]!;
    expect(morning.name).toBe("Mañana");
    expect(morning.operators.map((operator) => operator.name)).toEqual([
      "Ana",
      "Carlos",
    ]);
    expect(morning.operators).toEqual([
      { id: "21", name: "Ana", compliance: 95 },
      { id: "20", name: "Carlos", compliance: 75 },
    ]);
    expect(morning.lineNames).toEqual(["Línea 1", "Línea 2"]);
    expect(morning.activePlans).toBe(3);
    expect(morning.averageCompliance).toBe(85);
    expect(morning.reinspections).toBe(3);

    const night = shifts[1]!;
    expect(night.name).toBe("Noche");
    expect(night.averageCompliance).toBe(0);
    expect(night.activePlans).toBe(0);
  });

  it("omite turnos sin operarios y usa métricas vacías si faltan", () => {
    const shifts = ShiftMapper.fromRecords([
      { id: "1", name: "Solo", shift: "afternoon", lineNames: [] },
    ]);
    expect(shifts).toHaveLength(1);
    expect(shifts[0]).toMatchObject({
      id: "afternoon",
      name: "Tarde",
      averageCompliance: 0,
      activePlans: 0,
      reinspections: 0,
      operators: [{ id: "1", name: "Solo", compliance: 0 }],
    });
    expect(ShiftMapper.fromRecords([], new Map())).toEqual([]);
  });

  it("redondea el promedio de cumplimiento y soporta turnos vacíos", () => {
    const records: ShiftOperatorRecord[] = [
      { id: "a", name: "A", shift: "night", lineNames: [] },
      { id: "b", name: "B", shift: "night", lineNames: [] },
    ];
    const metrics = new Map([
      ["a", makeMetrics({ compliance: 50 })],
      ["b", makeMetrics({ compliance: 25 })],
    ]);
    const [night] = ShiftMapper.fromRecords(records, metrics);
    expect(night?.averageCompliance).toBe(38);
  });
});

describe("casos de uso de turnos", () => {
  it("delega la consulta en el repositorio", async () => {
    const repository = { getAllShifts: vi.fn(async () => [makeShift()]) };
    const useCases = createShiftUseCases(repository);
    expect(await useCases.getShifts()).toEqual([makeShift()]);
    expect(repository.getAllShifts).toHaveBeenCalledOnce();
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

interface ShiftBackend {
  lines: Array<{ id_line: number; name: string }>;
  lineOperators: Record<
    number,
    Array<{
      id_operator: number;
      id_user: number;
      name: string;
      shift: string;
      is_active: boolean;
    }>
  >;
  lineOperatorErrors?: Record<number, Error>;
  usersPage?: {
    items: Array<{
      id_user: number;
      name: string;
      occupation: "operator";
      is_active: boolean;
      id_operator: number | null;
      shift: string | null;
    }>;
    error?: Error;
  };
  plans: Array<{ id_plan: number; status: string }>;
  planDetails: Record<number, { tasks: Array<{ id_task: number }> }>;
  interventions: Record<number, Array<{ id_operator: number; id_task: number }>>;
  assignments: Record<number, Array<{ id_operator: number; id_plan: number }>>;
  reinspectionPages?: Array<{
    items: Array<{ id_operator: number }>;
    total: number;
  }>;
  failPlans?: boolean;
  failDetailFor?: number[];
  failInterventionsFor?: number[];
  failAssignmentsFor?: number[];
  failReinspections?: boolean;
  reinspectionFailOnOffset?: number;
  failPlansWithNonError?: Error;
}

function createShiftBackend(overrides: Partial<ShiftBackend> = {}): ShiftBackend {
  return {
    lines: [
      { id_line: 1, name: "Línea 1" },
      { id_line: 2, name: "Línea 2" },
    ],
    lineOperators: {
      1: [
        {
          id_operator: 20,
          id_user: 100,
          name: "Carlos",
          shift: "morning",
          is_active: true,
        },
      ],
      2: [
        {
          id_operator: 21,
          id_user: 101,
          name: "Diana",
          shift: "night",
          is_active: true,
        },
      ],
    },
    usersPage: {
      items: [
        {
          id_user: 100,
          name: "Carlos",
          occupation: "operator",
          is_active: true,
          id_operator: 20,
          shift: "morning",
        },
        {
          id_user: 102,
          name: "  ",
          occupation: "operator",
          is_active: true,
          id_operator: 22,
          shift: "afternoon",
        },
      ],
    },
    plans: [
      { id_plan: 1, status: "approved" },
      { id_plan: 2, status: "in_execution" },
      { id_plan: 3, status: "completed" },
      { id_plan: 4, status: "rejected" },
    ],
    planDetails: {
      1: { tasks: [{ id_task: 1 }, { id_task: 2 }] },
      2: { tasks: [{ id_task: 2 }, { id_task: 3 }] },
      3: { tasks: [{ id_task: 4 }] },
      4: { tasks: [{ id_task: 5 }] },
    },
    interventions: {
      1: [
        { id_operator: 20, id_task: 1 },
        { id_operator: 20, id_task: 1 },
      ],
      2: [{ id_operator: 21, id_task: 2 }],
      3: [{ id_operator: 20, id_task: 4 }],
      4: [{ id_operator: 20, id_task: 5 }],
    },
    assignments: {
      1: [
        { id_operator: 20, id_plan: 1 },
        { id_operator: 21, id_plan: 1 },
      ],
      2: [{ id_operator: 21, id_plan: 2 }],
      3: [{ id_operator: 20, id_plan: 3 }],
      4: [{ id_operator: 20, id_plan: 4 }],
    },
    reinspectionPages: [
      { items: [{ id_operator: 20 }, { id_operator: 21 }], total: 3 },
      { items: [{ id_operator: 20 }], total: 3 },
    ],
    ...overrides,
  };
}

function createShiftService(backend = createShiftBackend()) {
  const page = <T,>(items: T[], total = items.length) => ({
    items,
    total,
    limit: 200,
    offset: 0,
  });
  const http = fakeHttp();
  http.get.mockImplementation(async (url: string) => {
    if (url === "/lines?limit=200") return { data: page(backend.lines) };
    const lineOps = /^\/lines\/(\d+)\/operators$/.exec(url);
    if (lineOps) {
      const id = Number(lineOps[1]);
      const failure = backend.lineOperatorErrors?.[id];
      if (failure) throw failure;
      return { data: backend.lineOperators[id] ?? [] };
    }
    if (url === "/users?occupation=operator&limit=200") {
      if (backend.usersPage?.error) throw backend.usersPage.error;
      return {
        data: page(backend.usersPage?.items ?? []),
      };
    }
    if (url === "/plans?limit=200") {
      if (backend.failPlans) {
        throw backend.failPlansWithNonError ?? new Error("sin planes");
      }
      return { data: page(backend.plans) };
    }
    const planDetail = /^\/plans\/(\d+)$/.exec(url);
    if (planDetail) {
      const id = Number(planDetail[1]);
      if (backend.failDetailFor?.includes(id)) throw new Error("detalle");
      return { data: backend.planDetails[id] ?? { tasks: [] } };
    }
    const planInterventions = /^\/plans\/(\d+)\/interventions$/.exec(url);
    if (planInterventions) {
      const id = Number(planInterventions[1]);
      if (backend.failInterventionsFor?.includes(id)) throw new Error("intervenciones");
      return { data: backend.interventions[id] ?? [] };
    }
    const planAssignments = /^\/plans\/(\d+)\/assignments$/.exec(url);
    if (planAssignments) {
      const id = Number(planAssignments[1]);
      if (backend.failAssignmentsFor?.includes(id)) throw new Error("asignaciones");
      return { data: backend.assignments[id] ?? [] };
    }
    const reinspections = /^\/reinspections\?limit=200&offset=(\d+)$/.exec(url);
    if (reinspections) {
      if (backend.failReinspections) throw new Error("reinspecciones");
      const offset = Number(reinspections[1]);
      if (backend.reinspectionFailOnOffset === offset) {
        throw new Error("página fallida");
      }
      const pages = backend.reinspectionPages ?? [];
      const index = pages.findIndex((_, i) => i * 2 === offset);
      const pageData = pages[index] ?? { items: [], total: 0 };
      return {
        data: {
          items: pageData.items,
          total: pageData.total,
          limit: 200,
          offset,
        },
      };
    }
    throw new Error(`GET inesperado: ${url}`);
  });
  return { service: new ShiftService(http as unknown as HttpClient), http };
}

describe("ShiftService", () => {
  it("combina operarios de líneas y usuarios, calcula métricas y pagina reinspecciones", async () => {
    const { service, http } = createShiftService();
    const shifts = await service.getAllShifts();
    expect(http.get).toHaveBeenCalledWith("/users?occupation=operator&limit=200", true);
    expect(http.get).toHaveBeenCalledWith("/reinspections?limit=200&offset=0", true);
    expect(http.get).toHaveBeenCalledWith("/reinspections?limit=200&offset=2", true);
    expect(shifts.map((shift) => shift.id)).toEqual([
      "morning",
      "afternoon",
      "night",
    ]);

    const morning = shifts.find((shift) => shift.id === "morning")!;
    expect(morning.operators).toEqual([
      { id: "20", name: "Carlos", compliance: 75 },
    ]);
    // Carlos: plan1 tareas 1,2 (ejecutada 1) + plan3 tarea4 (ejecutada) + plan4 tarea5 (ejecutada)
    // total tareas 4, ejecutadas 3 => 75%, 2 planes activos (1), 2 reinspecciones
    expect(morning.averageCompliance).toBe(75);
    expect(morning.activePlans).toBe(1);
    expect(morning.reinspections).toBe(2);
    expect(morning.lineNames).toEqual(["Línea 1"]);

    const afternoon = shifts.find((shift) => shift.id === "afternoon")!;
    expect(afternoon.operators[0]).toEqual({
      id: "22",
      name: "Operario #22",
      compliance: 0,
    });

    const night = shifts.find((shift) => shift.id === "night")!;
    expect(night.operators).toEqual([
      { id: "21", name: "Diana", compliance: 25 },
    ]);
    // Diana: plan1 tareas 1,2 (sin intervenciones suyas) + plan2 tareas 2,3 (intervención en tarea2)
    // total 4, ejecutadas 1 => 25%, 2 planes activos (1 y 2)
    expect(night.activePlans).toBe(2);
    expect(night.reinspections).toBe(1);
  });

  it("tolera fallos por línea y usuarios inaccesibles sin perder operarios válidos", async () => {
    const backend = createShiftBackend({
      lineOperatorErrors: { 2: new Error("sin permiso") },
      usersPage: { items: [], error: new Error("sin permiso") },
    });
    backend.lineOperators[1] = [
      {
        id_operator: 20,
        id_user: 100,
        name: "Carlos",
        shift: "morning",
        is_active: true,
      },
    ];
    const { service } = createShiftService(backend);
    const shifts = await service.getAllShifts();
    expect(shifts.map((shift) => shift.id)).toEqual(["morning"]);
    expect(shifts[0]?.operators.map((operator) => operator.id)).toEqual(["20"]);
  });

  it("ignora operarios con id nulo", async () => {
    const backend = createShiftBackend();
    backend.usersPage = {
      items: [
        {
          id_user: 200,
          name: "Sin id",
          occupation: "operator",
          is_active: true,
          id_operator: null,
          shift: "morning",
        },
      ],
    };
    const { service } = createShiftService(backend);
    const shifts = await service.getAllShifts();
    expect(shifts.some((shift) => shift.operators.some((op) => op.id === "null"))).toBe(false);
  });

  it("si falla la carga de planes el cumplimiento y planes activos quedan en cero", async () => {
    const { service } = createShiftService(createShiftBackend({ failPlans: true }));
    const shifts = await service.getAllShifts();
    for (const shift of shifts) {
      expect(shift.activePlans).toBe(0);
      expect(shift.averageCompliance).toBe(0);
    }
    expect(shifts.find((shift) => shift.id === "morning")?.reinspections).toBe(2);
    expect(shifts.find((shift) => shift.id === "night")?.reinspections).toBe(1);
  });

  it("tolera fallos parciales en detalle, intervenciones y asignaciones de un plan", async () => {
    const backend = createShiftBackend({
      failDetailFor: [1],
      failInterventionsFor: [2],
      failAssignmentsFor: [3],
    });
    const { service } = createShiftService(backend);
    const shifts = await service.getAllShifts();
    const morning = shifts.find((shift) => shift.id === "morning")!;
    // plan 1 sin detalle no suma tareas; plan 3 sin asignaciones no cuenta; plan 4 sigue contando
    expect(morning.operators[0]?.compliance).toBe(100);
    const night = shifts.find((shift) => shift.id === "night")!;
    expect(night.operators[0]?.compliance).toBe(0);
  });

  it("si falla la página de reinspecciones conserva las ya cargadas", async () => {
    const { service } = createShiftService(
      createShiftBackend({ reinspectionFailOnOffset: 2 }),
    );
    const shifts = await service.getAllShifts();
    expect(shifts.find((shift) => shift.id === "morning")?.reinspections).toBe(1);
    expect(shifts.find((shift) => shift.id === "night")?.reinspections).toBe(1);
  });

  it("si falla la primera página de reinspecciones devuelve cero sin romper turnos", async () => {
    const { service } = createShiftService(
      createShiftBackend({ failReinspections: true }),
    );
    const shifts = await service.getAllShifts();
    expect(shifts.every((shift) => shift.reinspections === 0)).toBe(true);
  });
});

describe("useShifts", () => {
  it("consulta el caso de uso de turnos", async () => {
    vi.spyOn(shiftUseCases, "getShifts").mockResolvedValue([makeShift()]);
    const { result } = renderHookWithQuery(() => useShifts());
    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([makeShift()]);
  });
});

describe("ShiftDetailModal", () => {
  it("no renderiza sin turno", () => {
    renderWithProviders(<ShiftDetailModal shift={null} onClose={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra líneas, métricas y operarios del turno", async () => {
    renderWithProviders(
      <ShiftDetailModal shift={makeShift()} onClose={() => {}} />,
    );
    expect(
      await screen.findByRole("dialog", { name: "Turno Mañana" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Línea 1")).toBeInTheDocument();
    expect(screen.getByText("Carlos Operario")).toBeInTheDocument();
    expect(screen.getByText("Diana Operaria")).toBeInTheDocument();
    expect(screen.getByText("85%")).toBeInTheDocument();
    expect(screen.getByText("75% cumplimiento")).toBeInTheDocument();
  });

  it("muestra mensajes de respaldo sin líneas ni operarios", async () => {
    renderWithProviders(
      <ShiftDetailModal
        shift={makeShift({
          lineNames: [],
          operators: [],
          averageCompliance: 0,
          activePlans: 0,
          reinspections: 0,
        })}
        onClose={() => {}}
      />,
    );
    expect(await screen.findByText("Sin líneas asociadas")).toBeInTheDocument();
    expect(screen.getByText("Sin operarios asociados.")).toBeInTheDocument();
  });
});

describe("ShiftsPage", () => {
  const shifts = [
    makeShift(),
    makeShift({
      id: "night",
      name: "Noche",
      operators: [{ id: "22", name: "Elena Nocturna", compliance: 40 }],
      lineNames: ["Línea 2"],
      activePlans: 0,
      averageCompliance: 40,
      reinspections: 0,
    }),
  ];

  it("carga turnos, muestra estadísticas y filtra por texto", async () => {
    vi.spyOn(shiftUseCases, "getShifts").mockResolvedValue(shifts);
    const user = userEvent.setup();
    renderWithProviders(<ShiftsPage />, { path: "/shifts" });
    expect(await screen.findByText("Mañana")).toBeInTheDocument();
    expect(screen.getByText("Noche")).toBeInTheDocument();
    expect(screen.getByText("2 de 2 turnos")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();

    await user.type(
      screen.getByRole("searchbox", { name: "Buscar turnos u operarios" }),
      "elena",
    );
    expect(screen.getByText("1 de 2 turnos")).toBeInTheDocument();
    expect(screen.getByText("Noche")).toBeInTheDocument();
    expect(screen.queryByText("Mañana")).not.toBeInTheDocument();

    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "línea 2");
    expect(screen.getByText("Noche")).toBeInTheDocument();
    expect(screen.queryByText("Mañana")).not.toBeInTheDocument();
  });

  it("muestra estado vacío de búsqueda y error con reintento", async () => {
    vi.spyOn(shiftUseCases, "getShifts")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(shifts);
    const user = userEvent.setup();
    renderWithProviders(<ShiftsPage />, { path: "/shifts" });
    expect(
      await screen.findByText("No fue posible cargar los turnos."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Mañana")).toBeInTheDocument();
    await user.type(
      screen.getByRole("searchbox", { name: "Buscar turnos u operarios" }),
      "zzzz",
    );
    expect(screen.getByText("Sin turnos para esa búsqueda")).toBeInTheDocument();
  });

  it("abre el detalle del turno con clic y teclado y lo cierra", async () => {
    vi.spyOn(shiftUseCases, "getShifts").mockResolvedValue(shifts);
    const user = userEvent.setup();
    renderWithProviders(<ShiftsPage />, { path: "/shifts" });
    await screen.findByText("Mañana");
    await user.click(screen.getByRole("button", { name: "Ver detalle del turno Mañana" }));
    expect(screen.getByRole("dialog", { name: "Turno Mañana" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const nightCard = screen.getByRole("button", {
      name: "Ver detalle del turno Noche",
    });
    nightCard.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Turno Noche" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
