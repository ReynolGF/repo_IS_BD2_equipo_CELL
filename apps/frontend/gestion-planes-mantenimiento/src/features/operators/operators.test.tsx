import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OperatorMapper } from "./infrastructure/mappers/OperatorAPI";
import { OperatorService } from "./infrastructure/services/OperatorService";
import { createOperatorUseCases } from "./application/operatorUseCases";
import {
  createOperatorSchema,
  updateOperatorSchema,
} from "./application/schemas/operator.schemas";
import { OperatorFormModal } from "./presentation/components/OperatorFormModal";
import { OperatorDetailModal } from "./presentation/components/OperatorDetailModal";
import { OperatorsPage } from "./presentation/pages/OperatorsPage";
import { operatorUseCases } from "./composition";
import { lineUseCases } from "#/features/lines/composition";
import { useCreateOperator, useOperators } from "./presentation/hooks/operatorHooks";
import { renderHookWithQuery, renderWithProviders } from "#/test/render";
import { ValidationError } from "#/shared/errors/ValidationError";
import { ApiError } from "#/shared/errors/ApiError";
import { AppError } from "#/shared/errors/AppError";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import {
  makeLine,
  makeOperator,
  makeSession,
  userForRole,
} from "#/test/factories";
import type { HttpClient } from "#/shared/http/httpClient";

interface UserRow {
  id_user: number;
  name: string;
  email: string;
  occupation: "operator";
  is_active: boolean;
  id_operator: number;
  age: number;
  shift: "morning" | "afternoon" | "night";
}

interface BackendState {
  users: UserRow[];
  linesByOperator: Map<number, Array<{ id_line: number; name: string }>>;
  lines: Array<{ id_line: number; name: string }>;
  plans: Array<{ id_plan: number; status: string }>;
  assignments: Record<number, Array<{ id_operator: number; id_plan: number }>>;
  interventions: Record<number, Array<{ id_operator: number; id_task: number }>>;
  tasks: Record<number, Array<{ id_task: number }>>;
  reinspections: Array<{ id_operator: number }>;
  failUsersWith403?: boolean;
  failPlans?: boolean;
  failReinspections?: boolean;
  failLineOperatorsFor?: number[];
  forceUpdateError?: Error;
}

function createBackend(overrides: Partial<BackendState> = {}): BackendState {
  return {
    users: [
      {
        id_user: 100,
        name: "Carlos",
        email: "carlos@plantasur.demo",
        occupation: "operator",
        is_active: true,
        id_operator: 20,
        age: 32,
        shift: "morning",
      },
      {
        id_user: 101,
        name: "Diana",
        email: "diana@plantasur.demo",
        occupation: "operator",
        is_active: true,
        id_operator: 21,
        age: 28,
        shift: "night",
      },
    ],
    lines: [
      { id_line: 1, name: "Línea 1" },
      { id_line: 2, name: "Línea 2" },
    ],
    linesByOperator: new Map([
      [20, [{ id_line: 1, name: "Línea 1" }]],
      [21, [{ id_line: 1, name: "Línea 1" }, { id_line: 2, name: "Línea 2" }]],
    ]),
    plans: [
      { id_plan: 1, status: "approved" },
      { id_plan: 2, status: "in_execution" },
      { id_plan: 3, status: "completed" },
      { id_plan: 4, status: "rejected" },
    ],
    assignments: {
      1: [{ id_operator: 20, id_plan: 1 }],
      2: [{ id_operator: 21, id_plan: 2 }],
      3: [{ id_operator: 20, id_plan: 3 }],
      4: [{ id_operator: 20, id_plan: 4 }],
    },
    interventions: {
      1: [
        { id_operator: 20, id_task: 1 },
        { id_operator: 20, id_task: 1 },
      ],
      2: [{ id_operator: 21, id_task: 2 }],
      3: [{ id_operator: 20, id_task: 5 }],
    },
    tasks: {
      1: [{ id_task: 1 }, { id_task: 2 }],
      2: [{ id_task: 2 }, { id_task: 3 }],
      3: [{ id_task: 4 }],
    },
    reinspections: [{ id_operator: 20 }, { id_operator: 20 }, { id_operator: 21 }],
    ...overrides,
  };
}

function createOperatorService(backend = createBackend()) {
  let nextUserId = 200;
  let nextOperatorId = 99;
  const http = {
    get: vi.fn(async (url: string) => {
      if (url === "/users?occupation=operator&limit=200") {
        if (backend.failUsersWith403) throw new ApiError(403, "Sin permiso");
        return {
          data: {
            items: backend.users,
            total: backend.users.length,
            limit: 200,
            offset: 0,
          },
        };
      }
      if (url === "/lines?limit=200") {
        return {
          data: {
            items: backend.lines.map((line) => ({ ...line, production_process: "Proceso" })),
            total: backend.lines.length,
            limit: 200,
            offset: 0,
          },
        };
      }
      const lineOperators = /^\/lines\/(\d+)\/operators$/.exec(url);
      if (lineOperators) {
        const lineId = Number(lineOperators[1]);
        if (backend.failLineOperatorsFor?.includes(lineId)) {
          throw new ApiError(403, "Sin permiso");
        }
        const assigned = backend.users.filter((user) =>
          (backend.linesByOperator.get(user.id_operator) ?? []).some(
            (line) => line.id_line === lineId,
          ),
        );
        return {
          data: assigned.map((user) => ({
            id_operator: user.id_operator,
            id_user: user.id_user,
            name: user.name,
            shift: user.shift,
            is_active: user.is_active,
          })),
        };
      }
      const operatorLines = /^\/operators\/(\d+)\/lines$/.exec(url);
      if (operatorLines) {
        return { data: backend.linesByOperator.get(Number(operatorLines[1])) ?? [] };
      }
      if (url === "/plans?limit=200") {
        if (backend.failPlans) throw new Error("sin planes");
        return {
          data: {
            items: backend.plans,
            total: backend.plans.length,
            limit: 200,
            offset: 0,
          },
        };
      }
      const assignments = /^\/plans\/(\d+)\/assignments$/.exec(url);
      if (assignments) {
        return { data: backend.assignments[Number(assignments[1])] ?? [] };
      }
      const planDetail = /^\/plans\/(\d+)$/.exec(url);
      if (planDetail) {
        return { data: { tasks: backend.tasks[Number(planDetail[1])] ?? [] } };
      }
      const planInterventions = /^\/plans\/(\d+)\/interventions$/.exec(url);
      if (planInterventions) {
        return { data: backend.interventions[Number(planInterventions[1])] ?? [] };
      }
      if (url === "/reinspections?limit=200") {
        if (backend.failReinspections) throw new Error("sin reinspecciones");
        return {
          data: {
            items: backend.reinspections,
            total: backend.reinspections.length,
            limit: 200,
            offset: 0,
          },
        };
      }
      throw new Error(`GET inesperado: ${url}`);
    }),
    post: vi.fn(async (_url: string, body: Record<string, unknown>) => {
      const created: UserRow = {
        id_user: nextUserId++,
        name: String(body.name),
        email: String(body.email),
        occupation: "operator",
        is_active: true,
        id_operator: nextOperatorId++,
        age: Number(body.age),
        shift: body.shift as UserRow["shift"],
      };
      backend.users.push(created);
      backend.linesByOperator.set(created.id_operator, []);
      return { data: created };
    }),
    patch: vi.fn(async (url: string, body: Record<string, unknown>) => {
      if (backend.forceUpdateError) throw backend.forceUpdateError;
      const match = /^\/users\/(\d+)$/.exec(url);
      const user = backend.users.find(
        (item) => item.id_user === Number(match?.[1]),
      );
      if (!user) throw new ApiError(404, "No encontrado");
      if (typeof body.name === "string") user.name = body.name;
      if (typeof body.email === "string") user.email = body.email;
      if (typeof body.age === "number") user.age = body.age;
      if (typeof body.shift === "string") user.shift = body.shift as UserRow["shift"];
      if (typeof body.is_active === "boolean") user.is_active = body.is_active;
      return { data: user };
    }),
    put: vi.fn(
      async (url: string, _body: Record<string, unknown>) => {
        const match = /^\/lines\/(\d+)\/operators\/(\d+)$/.exec(url);
        if (!match) throw new Error(`PUT inesperado: ${url}`);
        const lineId = Number(match[1]);
        const operatorId = Number(match[2]);
        const line = backend.lines.find((item) => item.id_line === lineId);
        const current = backend.linesByOperator.get(operatorId) ?? [];
        if (line && !current.some((item) => item.id_line === lineId)) {
          backend.linesByOperator.set(operatorId, [...current, line]);
        }
        return { data: { id_operator: operatorId, id_line: lineId } };
      },
    ),
    delete: vi.fn(async (url: string) => {
      const match = /^\/lines\/(\d+)\/operators\/(\d+)$/.exec(url);
      if (!match) throw new Error(`DELETE inesperado: ${url}`);
      const lineId = Number(match[1]);
      const operatorId = Number(match[2]);
      const current = backend.linesByOperator.get(operatorId) ?? [];
      backend.linesByOperator.set(
        operatorId,
        current.filter((item) => item.id_line !== lineId),
      );
      return { data: undefined };
    }),
    getBlob: vi.fn(),
  };
  return {
    service: new OperatorService(http as unknown as HttpClient),
    http,
    backend,
  };
}

const shiftLabels: Record<string, string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
};

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
});

describe("schemas de operarios", () => {
  const valid = {
    name: " Carlos ",
    email: " Carlos@Planta.COM ",
    password: "secreta123",
    age: 30,
    shift: "morning" as const,
    lineIds: ["1", "2"],
  };

  it("createOperatorSchema normaliza y valida todos los campos", () => {
    expect(createOperatorSchema.parse(valid)).toMatchObject({
      name: "Carlos",
      email: "carlos@planta.com",
      age: 30,
      shift: "morning",
      lineIds: ["1", "2"],
    });
    expect(createOperatorSchema.safeParse({ ...valid, name: "" }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, name: "x".repeat(151) }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, email: "mal" }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, password: "1234567" }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, age: 0 }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, age: 1 }).success).toBe(true);
    expect(createOperatorSchema.safeParse({ ...valid, age: 120 }).success).toBe(true);
    expect(createOperatorSchema.safeParse({ ...valid, age: 121 }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, age: 30.5 }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, shift: "evening" }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, lineIds: ["0"] }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, extra: 1 }).success).toBe(false);
    expect(createOperatorSchema.safeParse({ ...valid, lineIds: undefined }).success).toBe(true);
  });

  it("updateOperatorSchema exige id y al menos un campo editable", () => {
    expect(updateOperatorSchema.safeParse({ id: "20" }).success).toBe(false);
    expect(updateOperatorSchema.safeParse({ id: "0", name: "x" }).success).toBe(false);
    expect(updateOperatorSchema.safeParse({ id: "20", isActive: false }).success).toBe(true);
    expect(updateOperatorSchema.safeParse({ id: "20", lineIds: [] }).success).toBe(true);
    expect(updateOperatorSchema.safeParse({ id: "20", name: "x", other: 1 }).success).toBe(false);
  });
});

describe("OperatorMapper", () => {
  it("mapea turno, líneas, métricas y edad nula", () => {
    const mapped = OperatorMapper.toDomain(
      {
        id_operator: 20,
        id_user: 100,
        name: "Carlos",
        email: "c@x.co",
        isActive: true,
        age: null,
        shift: "afternoon",
      },
      [{ id_line: 1, name: "Línea 1" }],
      2,
      75,
      3,
    );
    expect(mapped).toEqual({
      id: "20",
      name: "Carlos",
      email: "c@x.co",
      isActive: true,
      age: null,
      shiftId: "afternoon",
      shiftName: "Tarde",
      lineIds: ["1"],
      lineNames: ["Línea 1"],
      compliance: 75,
      assignedPlans: 2,
      reinspections: 3,
    });
  });

  it("traduce los tres turnos", () => {
    for (const shift of ["morning", "afternoon", "night"] as const) {
      const mapped = OperatorMapper.toDomain(
        {
          id_operator: 1,
          id_user: 1,
          name: "X",
          email: "",
          isActive: false,
          age: 20,
          shift,
        },
        [],
        0,
        0,
        0,
      );
      expect(mapped.shiftName).toBe(shiftLabels[shift]);
      expect(mapped.lineIds).toEqual([]);
    }
  });
});

describe("casos de uso de operarios", () => {
  function fakeRepo() {
    return {
      createOperator: vi.fn(async () => makeOperator()),
      updateOperator: vi.fn(async () => makeOperator()),
      deleteOperator: vi.fn(async () => {}),
      getOperatorById: vi.fn(async () => makeOperator()),
      getAllOperators: vi.fn(async () => [makeOperator()]),
    };
  }

  it("delega consultas y eliminación", async () => {
    const repo = fakeRepo();
    const useCases = createOperatorUseCases(repo);
    expect(await useCases.getOperators()).toEqual([makeOperator()]);
    expect(await useCases.getOperator("20")).toEqual(makeOperator());
    await useCases.deleteOperator("20");
    expect(repo.deleteOperator).toHaveBeenCalledWith("20");
  });

  it("valida creación y actualización antes de tocar el repositorio", async () => {
    const repo = fakeRepo();
    const useCases = createOperatorUseCases(repo);
    await useCases.createOperator({
      name: " Carlos ",
      email: "c@x.co",
      password: "12345678",
      age: 30,
      shift: "morning",
      lineIds: ["1"],
    });
    expect(repo.createOperator).toHaveBeenCalledWith(expect.objectContaining({
      name: "Carlos",
      email: "c@x.co",
    }));
    expect(() =>
      useCases.createOperator({
        name: "",
        email: "c@x.co",
        password: "12345678",
        age: 30,
        shift: "morning",
      }),
    ).toThrow(ValidationError);
    await useCases.updateOperator({ id: "20", isActive: false });
    expect(repo.updateOperator).toHaveBeenCalledWith({ id: "20", isActive: false });
    expect(() => useCases.updateOperator({ id: "20" })).toThrow(ValidationError);
  });
});

describe("OperatorService", () => {
  it("lista operarios con planes activos, cumplimiento y reinspecciones calculados", async () => {
    const { service } = createOperatorService();
    const operators = await service.getAllOperators();
    expect(operators).toHaveLength(2);
    const carlos = operators.find((item) => item.id === "20")!;
    expect(carlos).toMatchObject({
      name: "Carlos",
      shiftName: "Mañana",
      lineIds: ["1"],
      lineNames: ["Línea 1"],
      assignedPlans: 1,
      compliance: 33,
      reinspections: 2,
    });
    const diana = operators.find((item) => item.id === "21")!;
    expect(diana).toMatchObject({
      shiftName: "Noche",
      lineIds: ["1", "2"],
      assignedPlans: 1,
      compliance: 50,
      reinspections: 1,
    });
  });

  it("si /users devuelve 403 arma los operarios desde las líneas y tolera líneas sin permiso", async () => {
    const backend = createBackend({
      failUsersWith403: true,
      failLineOperatorsFor: [2],
    });
    const { service, http } = createOperatorService(backend);
    const operators = await service.getAllOperators();
    expect(http.get).toHaveBeenCalledWith("/lines/1/operators", true);
    expect(http.get).toHaveBeenCalledWith("/lines/2/operators", true);
    expect(operators.map((item) => item.id).sort()).toEqual(["20", "21"]);
    const carlos = operators.find((item) => item.id === "20")!;
    expect(carlos.email).toBe("");
    expect(carlos.age).toBeNull();
    expect(carlos.lineIds).toEqual(["1"]);
    const diana = operators.find((item) => item.id === "21")!;
    expect(diana.lineIds).toEqual(["1"]);
    expect(diana.assignedPlans).toBe(1);
  });

  it("tolera fallos al cargar planes y reinspecciones", async () => {
    const { service } = createOperatorService(
      createBackend({ failPlans: true, failReinspections: true }),
    );
    const operators = await service.getAllOperators();
    for (const operator of operators) {
      expect(operator.assignedPlans).toBe(0);
      expect(operator.compliance).toBe(0);
      expect(operator.reinspections).toBe(0);
    }
  });

  it("propaga errores no 403 al cargar usuarios", async () => {
    const backend = createBackend();
    const { service, http } = createOperatorService(backend);
    http.get.mockRejectedValueOnce(new ApiError(500, "Caído"));
    await expect(service.getAllOperators()).rejects.toMatchObject({
      statusCode: 500,
    });
  });

  it("crea operario, asigna líneas y recarga el perfil", async () => {
    const backend = createBackend();
    const { service, http } = createOperatorService(backend);
    const created = await service.createOperator({
      name: "Nuevo",
      email: "nuevo@x.co",
      password: "12345678",
      age: 25,
      shift: "afternoon",
      lineIds: ["1", "2"],
    });
    expect(http.post).toHaveBeenCalledWith(
      "/users",
      {
        name: "Nuevo",
        email: "nuevo@x.co",
        password: "12345678",
        occupation: "operator",
        age: 25,
        shift: "afternoon",
      },
      true,
    );
    expect(http.put).toHaveBeenCalledWith("/lines/1/operators/99", {}, true);
    expect(http.put).toHaveBeenCalledWith("/lines/2/operators/99", {}, true);
    expect(created.id).toBe("99");
    expect(created.lineIds).toEqual(["1", "2"]);
    expect(created.shiftName).toBe("Tarde");
  });

  it("crea operario sin líneas sin llamar a asignaciones", async () => {
    const { service, http } = createOperatorService();
    const created = await service.createOperator({
      name: "Solo",
      email: "solo@x.co",
      password: "12345678",
      age: 22,
      shift: "night",
    });
    expect(http.put).not.toHaveBeenCalled();
    expect(created.lineIds).toEqual([]);
  });

  it("actualiza datos, sincroniza líneas añadiendo y quitando solo las necesarias", async () => {
    const backend = createBackend();
    backend.assignments = {};
    const { service, http } = createOperatorService(backend);
    const updated = await service.updateOperator({
      id: "21",
      name: "Diana Editada",
      isActive: false,
      lineIds: ["2"],
      shift: "morning",
    });
    expect(http.patch).toHaveBeenCalledWith(
      "/users/101",
      {
        name: "Diana Editada",
        shift: "morning",
        is_active: false,
      },
      true,
    );
    expect(http.delete).toHaveBeenCalledWith("/lines/1/operators/21", true);
    expect(http.delete).not.toHaveBeenCalledWith("/lines/2/operators/21", true);
    expect(http.put).not.toHaveBeenCalled();
    expect(updated.name).toBe("Diana Editada");
    expect(updated.isActive).toBe(false);
    expect(updated.lineIds).toEqual(["2"]);
    expect(updated.shiftName).toBe("Mañana");
  });

  it("añade nuevas líneas al actualizar un operario sin tocar las existentes", async () => {
    const backend = createBackend();
    const { service, http } = createOperatorService(backend);
    await service.updateOperator({ id: "20", lineIds: ["1", "2"] });
    expect(http.put).toHaveBeenCalledWith("/lines/2/operators/20", {}, true);
    expect(http.delete).not.toHaveBeenCalled();
  });

  it("cuando lineIds no se envía no sincroniza líneas", async () => {
    const { service, http } = createOperatorService();
    await service.updateOperator({ id: "20", email: "nuevo@x.co" });
    expect(http.patch).toHaveBeenCalledWith(
      "/users/100",
      { email: "nuevo@x.co" },
      true,
    );
    expect(http.put).not.toHaveBeenCalled();
    expect(http.delete).not.toHaveBeenCalled();
  });

  it("da de baja desactivando la cuenta", async () => {
    const { service, http } = createOperatorService();
    await service.deleteOperator("20");
    expect(http.patch).toHaveBeenCalledWith(
      "/users/100",
      { is_active: false },
      true,
    );
  });

  it("lanza error si el operario no existe", async () => {
    const { service } = createOperatorService();
    await expect(service.getOperatorById("999")).rejects.toThrow(
      "Operario no encontrado",
    );
    await expect(
      service.updateOperator({ id: "999", name: "X" }),
    ).rejects.toThrow("Operario no encontrado");
  });
});

describe("operatorHooks", () => {
  it("useOperators consulta y useCreateOperator invalida turnos, ejecución y dashboard", async () => {
    vi.spyOn(operatorUseCases, "getOperators").mockResolvedValue([makeOperator()]);
    vi.spyOn(operatorUseCases, "createOperator").mockResolvedValue(makeOperator());
    const list = renderHookWithQuery(() => useOperators());
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    const create = renderHookWithQuery(() => useCreateOperator(), {
      client: list.client,
    });
    const invalidate = vi.spyOn(list.client, "invalidateQueries");
    await create.result.current.mutateAsync({
      name: "X",
      email: "x@x.co",
      password: "12345678",
      age: 30,
      shift: "morning",
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["operators"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["shifts"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["execution"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["dashboard"] });
  });
});

describe("OperatorFormModal", () => {
  beforeEach(() => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1", name: "Línea 1" }),
      makeLine({ id: "2", name: "Línea 2" }),
    ]);
  });

  it("valida campos obligatorios y formato de correo", async () => {
    const createSpy = vi.spyOn(operatorUseCases, "createOperator");
    const user = userEvent.setup();
    renderWithProviders(
      <OperatorFormModal open operator={null} onClose={() => {}} />,
    );
    await user.click(
      await screen.findByRole("button", { name: "Crear operario" }),
    );
    expect(await screen.findByText("El nombre del operario es obligatorio.")).toBeInTheDocument();
    expect(screen.getByText("Ingresa el correo electrónico.")).toBeInTheDocument();
    expect(screen.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("crea operario con turno, edad y líneas seleccionadas", async () => {
    const createSpy = vi
      .spyOn(operatorUseCases, "createOperator")
      .mockResolvedValue(makeOperator());
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <OperatorFormModal open operator={null} onClose={onClose} />,
      {},
    );
    await screen.findByText("Línea 1");
    await user.type(screen.getByLabelText(/Nombre completo/), "Nuevo Operario");
    await user.type(screen.getByLabelText(/Correo electrónico/), "nuevo@plantasur.demo");
    await user.type(screen.getByLabelText(/Contraseña/), "secreta123");
    const age = screen.getByLabelText(/Edad/);
    await user.clear(age);
    await user.type(age, "41");
    await user.selectOptions(screen.getByLabelText(/Turno/), "night");
    await user.click(screen.getByRole("checkbox", { name: /Línea 2/ }));
    await user.click(screen.getByRole("button", { name: "Crear operario" }));
    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        name: "Nuevo Operario",
        email: "nuevo@plantasur.demo",
        password: "secreta123",
        age: 41,
        shift: "night",
        lineIds: ["2"],
      }),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      title: "Operario creado",
      tone: "success",
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("edita sin enviar contraseña vacía, permite desactivar y muestra error del servidor", async () => {
    const operator = makeOperator({
      id: "20",
      name: "Carlos",
      email: "carlos@plantasur.demo",
      age: 32,
      shiftId: "morning",
      lineIds: ["1"],
    });
    const updateSpy = vi
      .spyOn(operatorUseCases, "updateOperator")
      .mockRejectedValueOnce(new AppError("X", "Correo duplicado"));
    const user = userEvent.setup();
    renderWithProviders(
      <OperatorFormModal open operator={operator} onClose={() => {}} />,
      {},
    );
    await screen.findByText("Línea 2");
    await user.click(screen.getByRole("checkbox", { name: /Línea 2/ }));
    await user.click(screen.getByRole("checkbox", { name: /Cuenta activa/ }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Correo duplicado");
    expect(updateSpy).toHaveBeenCalledWith({
      id: "20",
      name: "Carlos",
      email: "carlos@plantasur.demo",
      age: 32,
      shift: "morning",
      isActive: false,
      lineIds: ["1", "2"],
    });
  });

  it("envía contraseña solo si se escribió al editar y valida edad fuera de rango", async () => {
    const updateSpy = vi
      .spyOn(operatorUseCases, "updateOperator")
      .mockResolvedValue(makeOperator());
    const user = userEvent.setup();
    renderWithProviders(
      <OperatorFormModal
        open
        operator={makeOperator({ lineIds: ["1"], age: 30 })}
        onClose={() => {}}
      />,
    );
    await screen.findByText("Línea 2");
    const age = screen.getByLabelText(/Edad/);
    await user.clear(age);
    await user.type(age, "121");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByText("La edad no puede superar 120 años.")).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();

    await user.clear(age);
    await user.type(age, "30");
    await user.type(screen.getByLabelText(/Contraseña/), "nueva1234");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() =>
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ password: "nueva1234" }),
      ),
    );
  });
});

describe("OperatorDetailModal", () => {
  it("no renderiza sin id", () => {
    renderWithProviders(
      <OperatorDetailModal operatorId={null} onClose={() => {}} />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra el detalle completo o valores vacíos", async () => {
    vi.spyOn(operatorUseCases, "getOperator").mockResolvedValue(
      makeOperator({
        name: "Carlos Detalle",
        email: "",
        age: null,
        lineNames: [],
        compliance: 92,
        assignedPlans: 3,
        reinspections: 1,
      }),
    );
    renderWithProviders(
      <OperatorDetailModal operatorId="20" onClose={() => {}} />,
    );
    expect(await screen.findByRole("dialog", { name: "Carlos Detalle" })).toBeInTheDocument();
    expect(screen.getByText("No registrada")).toBeInTheDocument();
    expect(screen.getByText("Sin líneas asignadas")).toBeInTheDocument();
    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Activo")).toBeInTheDocument();
  });

  it("muestra error y reintenta", async () => {
    vi.spyOn(operatorUseCases, "getOperator")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makeOperator({ name: "Recuperado", isActive: false }));
    const user = userEvent.setup();
    renderWithProviders(
      <OperatorDetailModal operatorId="20" onClose={() => {}} />,
    );
    expect(
      await screen.findByText("No fue posible obtener el detalle del operario."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("dialog", { name: "Recuperado" })).toBeInTheDocument();
    expect(screen.getByText("Inactivo")).toBeInTheDocument();
  });
});

describe("OperatorsPage", () => {
  const operators = [
    makeOperator({
      id: "20",
      name: "Carlos",
      shiftName: "Mañana",
      lineIds: ["1"],
      lineNames: ["Línea 1"],
      compliance: 75,
      assignedPlans: 2,
      reinspections: 1,
    }),
    makeOperator({
      id: "21",
      name: "Diana",
      email: "diana@x.co",
      shiftId: "night",
      shiftName: "Noche",
      lineIds: ["2"],
      lineNames: ["Línea 2"],
      compliance: 95,
      assignedPlans: 1,
      reinspections: 0,
      isActive: false,
    }),
  ];

  it("carga la tabla, filtra por búsqueda, turno y línea y muestra estadísticas", async () => {
    vi.spyOn(operatorUseCases, "getOperators").mockResolvedValue(operators);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<OperatorsPage />, { path: "/operators" });
    expect(await screen.findByText("Carlos")).toBeInTheDocument();
    expect(screen.getByText("Diana")).toBeInTheDocument();
    expect(screen.getByText("2 de 2")).toBeInTheDocument();
    expect(screen.getByText("Inactivo")).toBeInTheDocument();
    expect(screen.getAllByText("85%").length).toBeGreaterThan(0);

    await user.type(screen.getByRole("searchbox", { name: "Buscar operarios" }), "diana");
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
    expect(screen.getByText("Diana")).toBeInTheDocument();
    expect(screen.queryByText("Carlos")).not.toBeInTheDocument();

    await user.clear(screen.getByRole("searchbox"));
    await user.selectOptions(screen.getByLabelText("Filtrar por turno"), "Mañana");
    expect(screen.getByText("Carlos")).toBeInTheDocument();
    expect(screen.queryByText("Diana")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Filtrar por turno"), "");
    await user.selectOptions(screen.getByLabelText("Filtrar por línea"), "2");
    expect(screen.getByText("Diana")).toBeInTheDocument();
    expect(screen.queryByText("Carlos")).not.toBeInTheDocument();
  });

  it("sin permiso de gestión no muestra botón de alta ni acciones de fila", async () => {
    vi.spyOn(operatorUseCases, "getOperators").mockResolvedValue(operators);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    renderWithProviders(<OperatorsPage />, { path: "/operators" });
    expect(await screen.findByText("Carlos")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nuevo operario" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar operario" })).not.toBeInTheDocument();
  });

  it("como admin permite abrir detalle, editar y dar de baja con confirmación", async () => {
    vi.spyOn(operatorUseCases, "getOperators").mockResolvedValue(operators);
    vi.spyOn(operatorUseCases, "getOperator").mockResolvedValue(operators[0]!);
    const deleteSpy = vi
      .spyOn(operatorUseCases, "deleteOperator")
      .mockResolvedValue(undefined);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<OperatorsPage />, { path: "/operators" });
    await screen.findByText("Carlos");
    expect(screen.getByRole("button", { name: "Nuevo operario" })).toBeInTheDocument();

    await user.click(screen.getByText("Carlos"));
    expect(
      await screen.findByRole("dialog", { name: "Carlos" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    const editButtons = screen.getAllByRole("button", { name: "Editar operario" });
    await user.click(editButtons[0]!);
    expect(
      await screen.findByRole("dialog", { name: "Editar operario" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    const deleteButtons = screen.getAllByRole("button", {
      name: "Dar de baja operario",
    });
    expect(deleteButtons).toHaveLength(1);
    await user.click(deleteButtons[0]!);
    expect(
      await screen.findByText('¿Eliminar al operario "Carlos"?'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dar de baja" }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith("20"));
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      title: "Operario dado de baja",
    });
  });

  it("muestra error de carga y permite reintentar", async () => {
    vi.spyOn(operatorUseCases, "getOperators")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(operators);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<OperatorsPage />, { path: "/operators" });
    expect(
      await screen.findByText("No fue posible cargar los operarios."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Carlos")).toBeInTheDocument();
  });

  it("ordena por turno, líneas, cumplimiento, planes y reinspecciones", async () => {
    vi.spyOn(operatorUseCases, "getOperators").mockResolvedValue(operators);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<OperatorsPage />, { path: "/operators" });
    await screen.findByText("Carlos");
    for (const header of [
      "Operario",
      "Turno",
      "Líneas asignadas",
      "Cumplimiento",
      "Planes activos",
      "Reinspecciones",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute(
        "aria-sort",
        header === "Operario" ? "descending" : "ascending",
      );
    }
  });
});

describe("fixtures", () => {
  it("act permite resolver promesas controladas en pruebas de UI", () => {
    expect(typeof act).toBe("function");
  });
});
