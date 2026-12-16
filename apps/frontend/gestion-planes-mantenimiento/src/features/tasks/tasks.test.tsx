import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TaskMapper } from "./infrastructure/mappers/TaskMapper";
import { TaskService } from "./infrastructure/services/TaskService";
import { createTaskUseCases } from "./application/taskUseCases";
import {
  createTaskSchema,
  updateTaskSchema,
} from "./application/schemas/task.schemas";
import { TaskFormModal } from "./presentation/components/TaskFormModal";
import { TaskDetailModal } from "./presentation/components/TaskDetailModal";
import { TasksPage } from "./presentation/pages/TasksPage";
import { taskUseCases } from "./composition";
import { systemUseCases } from "#/features/systems/composition";
import { useCreateTask, useTasks } from "./presentation/hooks/taskHooks";
import { renderHookWithQuery, renderWithProviders } from "#/test/render";
import { ValidationError } from "#/shared/errors/ValidationError";
import { ApiError } from "#/shared/errors/ApiError";
import { AppError } from "#/shared/errors/AppError";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import {
  makeSession,
  makeSystem,
  makeTask,
  userForRole,
} from "#/test/factories";
import type { HttpClient } from "#/shared/http/httpClient";

const taskApi = (overrides: Record<string, unknown> = {}) => ({
  id_task: 100,
  description: "Revisar rodamientos",
  type: "preventive",
  criticality_level: "medium",
  id_equipment: 10,
  equipment_name: "Bomba",
  id_creator_technician: 10,
  creator_name: "Laura Técnica",
  ...overrides,
});

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
});

describe("schemas de tareas", () => {
  it("createTaskSchema valida descripción, sistema, tipo y criticidad", () => {
    expect(
      createTaskSchema.parse({
        description: "  Revisar bomba ",
        systemId: "10",
        type: "preventive",
        criticality: "high",
      }),
    ).toEqual({
      description: "Revisar bomba",
      systemId: "10",
      type: "preventive",
      criticality: "high",
    });
    const base = {
      description: "abc",
      systemId: "10",
      type: "preventive" as const,
      criticality: "low" as const,
    };
    expect(createTaskSchema.safeParse({ ...base, description: "ab" }).success).toBe(false);
    expect(
      createTaskSchema.safeParse({ ...base, description: "x".repeat(501) }).success,
    ).toBe(false);
    expect(createTaskSchema.safeParse({ ...base, systemId: "0" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ ...base, type: "other" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ ...base, criticality: "urgent" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ ...base, extra: 1 }).success).toBe(false);
  });

  it("updateTaskSchema exige id y al menos un campo a modificar", () => {
    expect(updateTaskSchema.safeParse({ id: "100" }).success).toBe(false);
    expect(updateTaskSchema.safeParse({ id: "0", description: "abc" }).success).toBe(false);
    expect(updateTaskSchema.safeParse({ id: "100", criticality: "high" }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ id: "100", extra: 1 }).success).toBe(false);
  });
});

describe("TaskMapper", () => {
  it("mapea la tarea con línea y métricas y usa valores neutros si faltan", () => {
    const mapped = TaskMapper.toDomain(
      {
        id_task: 100,
        description: "Revisar",
        type: "corrective",
        criticality_level: "high",
        id_equipment: 10,
        equipment_name: "Bomba",
        id_creator_technician: 10,
        creator_name: "Laura",
      },
      { id_line: 1, name: "Línea 1", equipment: [{ id_equipment: 10 }] },
      4,
      2,
    );
    expect(mapped).toMatchObject({
      id: "100",
      title: null,
      description: "Revisar",
      systemId: "10",
      systemName: "Bomba",
      lineId: "1",
      lineName: "Línea 1",
      type: "corrective",
      criticality: "high",
      createdById: "10",
      createdByName: "Laura",
      duration: null,
      createdAt: null,
      usageCount: 4,
      timesExecuted: 2,
    });

    const withoutLine = TaskMapper.toDomain(
      {
        id_task: 5,
        description: "X",
        type: "preventive",
        criticality_level: "low",
        id_equipment: 1,
        equipment_name: "Y",
        id_creator_technician: 2,
        creator_name: "Z",
      },
      null,
      null,
      null,
    );
    expect(withoutLine.lineId).toBe("");
    expect(withoutLine.lineName).toBe("");
    expect(withoutLine.usageCount).toBeNull();
    expect(withoutLine.timesExecuted).toBeNull();
  });
});

describe("casos de uso de tareas", () => {
  function fakeRepo() {
    return {
      createTask: vi.fn(async () => makeTask()),
      updateTask: vi.fn(async () => makeTask()),
      deleteTask: vi.fn(async () => {}),
      getTaskById: vi.fn(async () => makeTask()),
      getAllTasks: vi.fn(async () => [makeTask()]),
    };
  }

  it("delega consultas y validaciones", async () => {
    const repo = fakeRepo();
    const useCases = createTaskUseCases(repo);
    expect(await useCases.getTasks()).toEqual([makeTask()]);
    expect(await useCases.getTask("100")).toEqual(makeTask());
    await useCases.deleteTask("100");
    expect(repo.deleteTask).toHaveBeenCalledWith("100");

    await useCases.createTask({
      description: " nueva tarea ",
      systemId: "10",
      type: "preventive",
      criticality: "medium",
    });
    expect(repo.createTask).toHaveBeenCalledWith({
      description: "nueva tarea",
      systemId: "10",
      type: "preventive",
      criticality: "medium",
    });
    expect(() =>
      useCases.createTask({
        description: "ab",
        systemId: "10",
        type: "preventive",
        criticality: "medium",
      }),
    ).toThrow(ValidationError);
    await useCases.updateTask({ id: "100", criticality: "high" });
    expect(repo.updateTask).toHaveBeenCalledWith({ id: "100", criticality: "high" });
    expect(() => useCases.updateTask({ id: "100" })).toThrow(ValidationError);
    expect(repo.createTask).toHaveBeenCalledTimes(1);
  });
});

interface TaskBackend {
  tasks: Record<number, ReturnType<typeof taskApi>>;
  lines: Array<{
    id_line: number;
    name: string;
    equipment: Array<{ id_equipment: number }>;
  }>;
  lineTasks: Record<number, number[]>;
  lineTaskError?: Record<number, Error>;
  plans: number[];
  planTasks: Record<number, number[]>;
  interventions: Record<number, number[]>;
  authorizedLineIds?: number[];
  failMetrics?: boolean;
}

function createBackend(overrides: Partial<TaskBackend> = {}): TaskBackend {
  return {
    tasks: {
      100: taskApi({ id_task: 100, description: "Revisar rodamientos" }),
      101: taskApi({
        id_task: 101,
        description: "Cambiar sello",
        id_equipment: 11,
        equipment_name: "Motor",
        type: "corrective",
        criticality_level: "high",
      }),
      102: taskApi({
        id_task: 102,
        description: "Alinear eje",
        id_equipment: 12,
        equipment_name: "Compresor",
      }),
    },
    lines: [
      {
        id_line: 1,
        name: "Línea 1",
        equipment: [{ id_equipment: 10 }, { id_equipment: 11 }],
      },
      {
        id_line: 2,
        name: "Línea 2",
        equipment: [{ id_equipment: 12 }],
      },
    ],
    lineTasks: { 1: [100, 101], 2: [102] },
    plans: [1],
    planTasks: { 1: [100, 101] },
    interventions: { 1: [100] },
    ...overrides,
  };
}

function createTaskService(backend = createBackend()) {
  let nextId = 500;
  const page = <T,>(items: T[]) => ({
    items,
    total: items.length,
    limit: 200,
    offset: 0,
  });
  const http = {
    get: vi.fn(async (url: string) => {
      if (url === "/lines?limit=200") {
        return { data: page(backend.lines) };
      }
      if (url === "/plans?limit=200") {
        if (backend.failMetrics) throw new Error("sin planes");
        return { data: page(backend.plans.map((id) => ({ id_plan: id }))) };
      }
      const planDetail = /^\/plans\/(\d+)$/.exec(url);
      if (planDetail) {
        const id = Number(planDetail[1]);
        return {
          data: {
            id_plan: id,
            tasks: (backend.planTasks[id] ?? []).map(
              (taskId) => backend.tasks[taskId] ?? taskApi({ id_task: taskId }),
            ),
          },
        };
      }
      const planInterventions = /^\/plans\/(\d+)\/interventions$/.exec(url);
      if (planInterventions) {
        const id = Number(planInterventions[1]);
        return {
          data: (backend.interventions[id] ?? []).map((taskId) => ({
            id_task: taskId,
          })),
        };
      }
      if (url === "/technicians/me/authorizations") {
        if (backend.authorizedLineIds === undefined) {
          throw new ApiError(403, "Sin permiso");
        }
        return { data: backend.authorizedLineIds.map((id) => ({ id_line: id })) };
      }
      const lineTasks = /^\/lines\/(\d+)\/tasks\?limit=200$/.exec(url);
      if (lineTasks) {
        const id = Number(lineTasks[1]);
        const failure = backend.lineTaskError?.[id];
        if (failure) throw failure;
        return {
          data: page(
            (backend.lineTasks[id] ?? [])
              .map((taskId) => backend.tasks[taskId])
              .filter(Boolean),
          ),
        };
      }
      const taskDetail = /^\/tasks\/(\d+)$/.exec(url);
      if (taskDetail) {
        const task = backend.tasks[Number(taskDetail[1])];
        if (!task) throw new ApiError(404, "No existe");
        return { data: task };
      }
      throw new Error(`GET inesperado: ${url}`);
    }),
    post: vi.fn(async (_url: string, body: Record<string, unknown>) => {
      const id = nextId++;
      const created = taskApi({
        id_task: id,
        description: body.description,
        type: body.type,
        criticality_level: body.criticality_level,
        id_equipment: body.id_equipment,
      });
      backend.tasks[id] = created;
      backend.lines[0]!.equipment.push({ id_equipment: id });
      backend.lineTasks[1]!.push(id);
      return { data: created };
    }),
    patch: vi.fn(async (url: string, body: Record<string, unknown>) => {
      const id = Number(/^\/tasks\/(\d+)$/.exec(url)?.[1]);
      const current = backend.tasks[id]!;
      Object.assign(current, body);
      return { data: current };
    }),
    put: vi.fn(),
    delete: vi.fn(async () => ({ data: undefined })),
    getBlob: vi.fn(),
  };
  return {
    service: new TaskService(http as unknown as HttpClient),
    http,
    backend,
  };
}

describe("TaskService", () => {
  it("crea tarea con el contrato API y devuelve el perfil enriquecido", async () => {
    const { service, http } = createTaskService();
    const created = await service.createTask({
      description: "Nueva tarea",
      systemId: "10",
      type: "preventive",
      criticality: "high",
    });
    expect(http.post).toHaveBeenCalledWith(
      "/tasks",
      {
        description: "Nueva tarea",
        type: "preventive",
        criticality_level: "high",
        id_equipment: 10,
      },
      true,
    );
    expect(created.id).toBe("500");
    expect(created.lineName).toBe("Línea 1");
  });

  it("actualiza solo campos definidos y elimina", async () => {
    const { service, http } = createTaskService();
    const updated = await service.updateTask({
      id: "100",
      description: "Editada",
      systemId: "11",
      type: "corrective",
      criticality: "low",
    });
    expect(http.patch).toHaveBeenCalledWith(
      "/tasks/100",
      {
        description: "Editada",
        type: "corrective",
        criticality_level: "low",
        id_equipment: 11,
      },
      true,
    );
    expect(updated.description).toBe("Editada");
    await service.updateTask({ id: "100", criticality: "high" });
    expect(http.patch).toHaveBeenLastCalledWith(
      "/tasks/100",
      { criticality_level: "high" },
      true,
    );
    await service.deleteTask("100");
    expect(http.delete).toHaveBeenCalledWith("/tasks/100", true);
  });

  it("obtiene detalle con línea resuelta y métricas de uso/ejecución", async () => {
    const backend = createBackend({
      plans: [1, 2],
      planTasks: { 1: [100, 101], 2: [100, 102] },
      interventions: { 1: [100, 100], 2: [101] },
    });
    const { service } = createTaskService(backend);
    const task = await service.getTaskById("100");
    expect(task.lineName).toBe("Línea 1");
    expect(task.usageCount).toBe(2);
    expect(task.timesExecuted).toBe(2);
  });

  it("si falla la carga de planes devuelve métricas nulas", async () => {
    const { service } = createTaskService(createBackend({ failMetrics: true }));
    const task = await service.getTaskById("100");
    expect(task.usageCount).toBeNull();
    expect(task.timesExecuted).toBeNull();
  });

  it("lista tareas visibles, deduplicadas y con métricas", async () => {
    const backend = createBackend();
    // duplica la tarea 100 en línea 2 para verificar deduplicación
    backend.lineTasks[2] = [102, 100];
    const { service, http } = createTaskService(backend);
    const tasks = await service.getAllTasks();
    expect(http.get).toHaveBeenCalledWith("/technicians/me/authorizations", true);
    expect(tasks.map((task) => task.id)).toEqual(["100", "101", "102"]);
    const task100 = tasks.find((task) => task.id === "100")!;
    expect(task100).toMatchObject({ usageCount: 1, timesExecuted: 1 });
  });

  it("filtra por líneas autorizadas del técnico y omite líneas con 403/404", async () => {
    const backend = createBackend({
      authorizedLineIds: [1, 99],
      lineTaskError: { 99: new ApiError(403, "Sin permiso") },
    });
    backend.lines.push({
      id_line: 99,
      name: "Línea 99",
      equipment: [],
    });
    const { service } = createTaskService(backend);
    const tasks = await service.getAllTasks();
    expect(tasks.map((task) => task.id)).toEqual(["100", "101"]);
  });

  it("propaga errores no 403/404 al consultar tareas de una línea", async () => {
    const backend = createBackend({
      authorizedLineIds: [1],
      lineTaskError: { 1: new ApiError(500, "Servidor caído") },
    });
    const { service } = createTaskService(backend);
    await expect(service.getAllTasks()).rejects.toMatchObject({
      statusCode: 500,
    });
  });

  it("tolera autorizaciones no disponibles y muestra todas las líneas", async () => {
    const { service } = createTaskService(createBackend());
    const tasks = await service.getAllTasks();
    expect(tasks).toHaveLength(3);
  });
});

describe("taskHooks", () => {
  it("useTasks consulta y useCreateTask invalida tareas, dashboard y reportes", async () => {
    vi.spyOn(taskUseCases, "getTasks").mockResolvedValue([makeTask()]);
    vi.spyOn(taskUseCases, "createTask").mockResolvedValue(makeTask());
    const list = renderHookWithQuery(() => useTasks());
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    const create = renderHookWithQuery(() => useCreateTask(), {
      client: list.client,
    });
    const invalidate = vi.spyOn(list.client, "invalidateQueries");
    await create.result.current.mutateAsync({
      description: "Tarea",
      systemId: "10",
      type: "preventive",
      criticality: "low",
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["tasks"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["dashboard"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["reports"] });
  });
});

describe("TaskFormModal", () => {
  beforeEach(() => {
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue([
      makeSystem({ id: "10", name: "Bomba", lineName: "Línea 1" }),
      makeSystem({ id: "11", name: "Motor", lineName: "Línea 2" }),
    ]);
  });

  it("valida descripción mínima y sistema obligatorio", async () => {
    const createSpy = vi.spyOn(taskUseCases, "createTask");
    const user = userEvent.setup();
    renderWithProviders(<TaskFormModal open task={null} onClose={() => {}} />);
    await screen.findByRole("option", { name: /Bomba/ });
    await user.type(screen.getByLabelText(/Descripción/), "ab");
    await user.click(screen.getByRole("button", { name: "Crear tarea" }));
    expect(
      await screen.findByText("La descripción debe tener al menos 3 caracteres."),
    ).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("crea una tarea con el primer sistema por defecto y muestra toast", async () => {
    const createSpy = vi
      .spyOn(taskUseCases, "createTask")
      .mockResolvedValue(makeTask());
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<TaskFormModal open task={null} onClose={onClose} />);
    await screen.findByRole("option", { name: /Bomba/ });
    await user.type(screen.getByLabelText(/Descripción/), "Revisar acople");
    await user.selectOptions(screen.getByLabelText(/Tipo/), "predictive");
    await user.selectOptions(screen.getByLabelText(/Criticidad/), "high");
    expect(screen.getByText(/Se registrará en Línea 1/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Crear tarea" }));
    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        description: "Revisar acople",
        systemId: "10",
        type: "predictive",
        criticality: "high",
      }),
    );
    expect(useToastStore.getState().toasts[0]?.title).toBe("Tarea creada");
    expect(onClose).toHaveBeenCalled();
  });

  it("edita tarea precargada, permite cambiar sistema y muestra error del servidor", async () => {
    const task = makeTask({
      id: "100",
      description: "Original",
      systemId: "10",
      type: "preventive",
      criticality: "low",
    });
    const updateSpy = vi
      .spyOn(taskUseCases, "updateTask")
      .mockRejectedValueOnce(new AppError("X", "Conflicto al guardar"));
    const user = userEvent.setup();
    renderWithProviders(<TaskFormModal open task={task} onClose={() => {}} />);
    await screen.findByRole("option", { name: /Motor/ });
    expect(screen.getByLabelText(/Descripción/)).toHaveValue("Original");
    await user.selectOptions(screen.getByLabelText(/Sistema o equipo/), "11");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Conflicto al guardar");
    expect(updateSpy).toHaveBeenCalledWith({
      id: "100",
      description: "Original",
      systemId: "11",
      type: "preventive",
      criticality: "low",
    });
  });
});

describe("TaskDetailModal", () => {
  it("no renderiza sin id", () => {
    renderWithProviders(<TaskDetailModal taskId={null} onClose={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra detalle completo con duración y fecha", async () => {
    vi.spyOn(taskUseCases, "getTask").mockResolvedValue(
      makeTask({
        description: "Tarea detalle",
        systemName: "Bomba",
        lineName: "Línea 1",
        usageCount: 4,
        timesExecuted: 3,
        duration: 45,
        createdAt: new Date(2026, 5, 15, 10),
      }),
    );
    renderWithProviders(<TaskDetailModal taskId="100" onClose={() => {}} />);
    expect(await screen.findByText("Tarea detalle")).toBeInTheDocument();
    expect(screen.getByText("45 min")).toBeInTheDocument();
    expect(screen.getByText("15 de jun de 2026")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("Preventivo")).toBeInTheDocument();
  });

  it("muestra Sin línea y valores pendientes cuando faltan datos", async () => {
    vi.spyOn(taskUseCases, "getTask").mockResolvedValue(
      makeTask({
        lineName: "",
        usageCount: null,
        timesExecuted: null,
        duration: null,
        createdAt: null,
      }),
    );
    renderWithProviders(<TaskDetailModal taskId="100" onClose={() => {}} />);
    expect(await screen.findByText("Sin línea")).toBeInTheDocument();
    expect(screen.getByText("No registrada")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
  });

  it("muestra error y reintenta la carga", async () => {
    vi.spyOn(taskUseCases, "getTask")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makeTask({ description: "Recuperada" }));
    const user = userEvent.setup();
    renderWithProviders(<TaskDetailModal taskId="100" onClose={() => {}} />);
    expect(
      await screen.findByText("No fue posible obtener el detalle de la tarea."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Recuperada")).toBeInTheDocument();
  });
});

describe("TasksPage", () => {
  const tasks = [
    makeTask({
      id: "100",
      description: "Revisar rodamientos",
      systemId: "10",
      systemName: "Bomba",
      lineId: "1",
      lineName: "Línea 1",
      type: "preventive",
      criticality: "high",
      createdById: "10",
      createdByName: "Laura",
      usageCount: 3,
    }),
    makeTask({
      id: "101",
      description: "Cambiar sello",
      systemId: "11",
      systemName: "Motor",
      lineId: "2",
      lineName: "Línea 2",
      type: "corrective",
      criticality: "medium",
      createdById: "11",
      createdByName: "Pedro",
      usageCount: 0,
    }),
  ];

  it("muestra carga, datos y filtra por búsqueda, tipo, criticidad y línea", async () => {
    vi.spyOn(taskUseCases, "getTasks").mockResolvedValue(tasks);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<TasksPage />, { path: "/tasks" });
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.getByText("Cambiar sello")).toBeInTheDocument();
    expect(screen.getByText("2 de 2")).toBeInTheDocument();

    await user.type(screen.getByRole("searchbox", { name: "Buscar tareas" }), "motor");
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
    expect(screen.getByText("Cambiar sello")).toBeInTheDocument();
    expect(screen.queryByText("Revisar rodamientos")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    await user.selectOptions(screen.getByLabelText("Filtrar por tipo de tarea"), "corrective");
    expect(screen.getByText("Cambiar sello")).toBeInTheDocument();
    expect(screen.queryByText("Revisar rodamientos")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Filtrar por tipo de tarea"), "");
    await user.selectOptions(screen.getByLabelText("Filtrar por criticidad"), "high");
    expect(screen.getByText("Revisar rodamientos")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Filtrar por criticidad"), "");
    await user.selectOptions(screen.getByLabelText("Filtrar por línea"), "2");
    expect(screen.getByText("Cambiar sello")).toBeInTheDocument();
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
  });

  it("técnico solo ve acciones en sus propias tareas", async () => {
    vi.spyOn(taskUseCases, "getTasks").mockResolvedValue(tasks);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    renderWithProviders(<TasksPage />, { path: "/tasks" });
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nueva tarea" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Editar tarea" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Eliminar tarea" })).toHaveLength(1);
  });

  it("jefe sin permisos de gestión no ve acciones ni alta", async () => {
    vi.spyOn(taskUseCases, "getTasks").mockResolvedValue(tasks);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    renderWithProviders(<TasksPage />, { path: "/tasks" });
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nueva tarea" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar tarea" })).not.toBeInTheDocument();
  });

  it("muestra error y permite reintentar", async () => {
    vi.spyOn(taskUseCases, "getTasks")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(tasks);
    const user = userEvent.setup();
    renderWithProviders(<TasksPage />, { path: "/tasks" });
    expect(
      await screen.findByText("No fue posible cargar el catálogo de tareas."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
  });

  it("permite abrir detalle, crear, editar y eliminar tarea propia", async () => {
    vi.spyOn(taskUseCases, "getTasks").mockResolvedValue(tasks);
    vi.spyOn(taskUseCases, "getTask").mockResolvedValue(tasks[0]!);
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue([makeSystem()]);
    const deleteSpy = vi
      .spyOn(taskUseCases, "deleteTask")
      .mockResolvedValue(undefined);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<TasksPage />, { path: "/tasks" });
    await screen.findByText("Revisar rodamientos");

    await user.click(screen.getByRole("button", { name: "Nueva tarea" }));
    expect(
      await screen.findByRole("dialog", { name: "Incorporar tarea" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    await user.click(screen.getByText("Revisar rodamientos"));
    expect(
      await screen.findByRole("dialog", { name: "Detalle de la tarea" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    await user.click(screen.getByRole("button", { name: "Editar tarea" }));
    expect(
      await screen.findByRole("dialog", { name: "Editar tarea" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    await user.click(screen.getByRole("button", { name: "Eliminar tarea" }));
    expect(
      await screen.findByText('¿Eliminar la tarea "Revisar rodamientos"?'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith("100"));
    expect(useToastStore.getState().toasts[0]?.title).toBe("Tarea eliminada");
  });

  it("ordena por sistema, tipo, criticidad, creador y usos en planes", async () => {
    vi.spyOn(taskUseCases, "getTasks").mockResolvedValue(tasks);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<TasksPage />, { path: "/tasks" });
    await screen.findByText("Revisar rodamientos");
    for (const header of [
      "Tarea",
      "Sistema / equipo",
      "Tipo",
      "Criticidad",
      "Creador",
      "Usos en planes",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute(
        "aria-sort",
        header === "Tarea" ? "descending" : "ascending",
      );
    }
  });
});
