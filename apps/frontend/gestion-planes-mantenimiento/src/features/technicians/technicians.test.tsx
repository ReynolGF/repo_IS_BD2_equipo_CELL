import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TechnicianMapper, type TechnicianUserAPI } from "./infrastructure/mappers/TechnicianAPI";
import { TechnicianService } from "./infrastructure/services/TechnicianService";
import { createTechnicianUseCases } from "./application/technicianUseCases";
import {
  createTechnicianSchema,
  updateTechnicianSchema,
} from "./application/schemas/technician.schemas";
import { TechnicianFormModal } from "./presentation/components/TechnicianFormModal";
import { TechnicianDetailModal } from "./presentation/components/TechnicianDetailModal";
import { TechnicianPage } from "./presentation/pages/TechnicianPage";
import { technicianUseCases } from "./composition";
import { lineUseCases } from "#/features/lines/composition";
import {
  useCreateTechnician,
  useTechnicians,
} from "./presentation/hooks/technicianHooks";
import { renderHookWithQuery, renderWithProviders } from "#/test/render";
import { ValidationError } from "#/shared/errors/ValidationError";
import { ApiError } from "#/shared/errors/ApiError";
import { AppError } from "#/shared/errors/AppError";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import {
  makeLine,
  makeSession,
  makeTechnician,
  userForRole,
} from "#/test/factories";
import type { HttpClient } from "#/shared/http/httpClient";

interface TechUser extends TechnicianUserAPI {
  id_user: number;
}

interface Authorization {
  id_line: number;
  can_generate: boolean;
  can_validate: boolean;
}

interface BackendState {
  users: TechUser[];
  lines: Array<{ id_line: number; name: string }>;
  authorizations: Map<number, Authorization[]>;
  plans: Array<{ id_plan: number; id_creator_technician: number; status: string }>;
  tasksByLine: Record<number, Array<{ id_task: number; id_creator_technician: number }>>;
  failPlans?: boolean;
  failTasks?: boolean;
  failAuthorizations?: boolean;
}

function createBackend(overrides: Partial<BackendState> = {}): BackendState {
  return {
    users: [
      {
        id_user: 100,
        name: "Laura Técnica",
        email: "laura@plantasur.demo",
        occupation: "technician",
        is_active: true,
        id_technician: 10,
        specialty: "Mecánica",
      },
      {
        id_user: 101,
        name: "Pedro Técnico",
        email: "pedro@plantasur.demo",
        occupation: "technician",
        is_active: false,
        id_technician: 11,
        specialty: "Eléctrica",
      },
    ],
    lines: [
      { id_line: 1, name: "Línea 1" },
      { id_line: 2, name: "Línea 2" },
    ],
    authorizations: new Map<number, Authorization[]>([
      [
        10,
        [
          { id_line: 1, can_generate: true, can_validate: true },
          { id_line: 2, can_generate: false, can_validate: true },
        ],
      ],
      [11, []],
    ]),
    plans: [
      { id_plan: 1, id_creator_technician: 10, status: "approved" },
      { id_plan: 2, id_creator_technician: 10, status: "completed" },
      { id_plan: 3, id_creator_technician: 10, status: "in_execution" },
      { id_plan: 4, id_creator_technician: 11, status: "approved" },
    ],
    tasksByLine: {
      1: [
        { id_task: 1, id_creator_technician: 10 },
        { id_task: 2, id_creator_technician: 11 },
      ],
      2: [{ id_task: 3, id_creator_technician: 10 }],
    },
    ...overrides,
  };
}

function createTechnicianService(backend = createBackend()) {
  let nextUser = 200;
  let nextTech = 99;
  const page = <T,>(items: T[]) => ({
    items,
    total: items.length,
    limit: 200,
    offset: 0,
  });
  const http = {
    get: vi.fn(async (url: string) => {
      if (url === "/users?occupation=technician&limit=200") {
        return { data: page(backend.users) };
      }
      if (url === "/lines?limit=200") {
        return { data: page(backend.lines) };
      }
      const authMatch = /^\/technicians\/(\d+)\/authorizations$/.exec(url);
      if (authMatch) {
        if (backend.failAuthorizations) throw new Error("sin permiso");
        return {
          data: backend.authorizations.get(Number(authMatch[1])) ?? [],
        };
      }
      if (url === "/plans?limit=200") {
        if (backend.failPlans) throw new Error("sin planes");
        return { data: page(backend.plans) };
      }
      const lineTasks = /^\/lines\/(\d+)\/tasks\?limit=200$/.exec(url);
      if (lineTasks) {
        if (backend.failTasks) throw new Error("sin tareas");
        return { data: page(backend.tasksByLine[Number(lineTasks[1])] ?? []) };
      }
      throw new Error(`GET inesperado: ${url}`);
    }),
    post: vi.fn(async (_url: string, body: Record<string, unknown>) => {
      const created: TechUser = {
        id_user: nextUser++,
        name: String(body.name),
        email: String(body.email),
        occupation: "technician",
        is_active: true,
        id_technician: nextTech++,
        specialty: String(body.specialty),
      };
      backend.users.push(created);
      backend.authorizations.set(created.id_technician, []);
      return { data: created };
    }),
    patch: vi.fn(async (url: string, body: Record<string, unknown>) => {
      const match = /^\/users\/(\d+)$/.exec(url);
      const user = backend.users.find(
        (item) => item.id_user === Number(match?.[1]),
      );
      if (!user) throw new ApiError(404, "No encontrado");
      if (typeof body.name === "string") user.name = body.name;
      if (typeof body.email === "string") user.email = body.email;
      if (typeof body.specialty === "string") user.specialty = body.specialty;
      if (typeof body.is_active === "boolean") user.is_active = body.is_active;
      return { data: user };
    }),
    put: vi.fn(
      async (url: string, body: { can_generate: boolean; can_validate: boolean }) => {
        const match = /^\/lines\/(\d+)\/authorizations\/(\d+)$/.exec(url);
        if (!match) throw new Error(`PUT inesperado: ${url}`);
        const lineId = Number(match[1]);
        const techId = Number(match[2]);
        const current = backend.authorizations.get(techId) ?? [];
        const others = current.filter((item) => item.id_line !== lineId);
        backend.authorizations.set(techId, [
          ...others,
          { id_line: lineId, ...body },
        ]);
        return {
          data: { id_line: lineId, ...body },
        };
      },
    ),
    delete: vi.fn(async (url: string) => {
      const match = /^\/lines\/(\d+)\/authorizations\/(\d+)$/.exec(url);
      if (!match) throw new Error(`DELETE inesperado: ${url}`);
      const lineId = Number(match[1]);
      const techId = Number(match[2]);
      const current = backend.authorizations.get(techId) ?? [];
      backend.authorizations.set(
        techId,
        current.filter((item) => item.id_line !== lineId),
      );
      return { data: undefined };
    }),
    getBlob: vi.fn(),
  };
  return {
    service: new TechnicianService(http as unknown as HttpClient),
    http,
    backend,
  };
}

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
});

describe("schemas de técnicos", () => {
  const base = {
    name: " Laura ",
    email: " Laura@Planta.COM ",
    specialty: " Mecánica ",
    password: "secreta123",
  };

  it("createTechnicianSchema normaliza datos y aplica regla de autorizaciones", () => {
    expect(createTechnicianSchema.parse(base)).toEqual({
      name: "Laura",
      email: "laura@planta.com",
      specialty: "Mecánica",
      password: "secreta123",
    });
    expect(
      createTechnicianSchema.safeParse({
        ...base,
        lineIds: ["1"],
        canGenerate: false,
        canValidate: false,
      }).success,
    ).toBe(false);
    const invalid = createTechnicianSchema.safeParse({
      ...base,
      lineIds: ["1"],
      canGenerate: false,
      canValidate: false,
    });
    if (!invalid.success) {
      expect(invalid.error.issues[0]?.message).toContain(
        "Debe concederse al menos un permiso",
      );
    }
    expect(
      createTechnicianSchema.safeParse({
        ...base,
        lineIds: ["1"],
        canGenerate: false,
        canValidate: true,
      }).success,
    ).toBe(true);
    expect(
      createTechnicianSchema.safeParse({
        ...base,
        lineIds: [],
        canGenerate: false,
        canValidate: false,
      }).success,
    ).toBe(true);
    expect(
      createTechnicianSchema.safeParse({ ...base, lineIds: ["0"] }).success,
    ).toBe(false);
    expect(
      createTechnicianSchema.safeParse({ ...base, specialty: "" }).success,
    ).toBe(false);
    expect(
      createTechnicianSchema.safeParse({ ...base, password: "corta" }).success,
    ).toBe(false);
    expect(
      createTechnicianSchema.safeParse({ ...base, extra: true }).success,
    ).toBe(false);
  });

  it("updateTechnicianSchema exige id, algún campo editable y valida permisos", () => {
    expect(updateTechnicianSchema.safeParse({ id: "10" }).success).toBe(false);
    expect(updateTechnicianSchema.safeParse({ id: "0", name: "x" }).success).toBe(false);
    expect(updateTechnicianSchema.safeParse({ id: "10", isActive: false }).success).toBe(true);
    expect(updateTechnicianSchema.safeParse({ id: "10", lineIds: [] }).success).toBe(true);
    expect(
      updateTechnicianSchema.safeParse({
        id: "10",
        name: "X",
        lineIds: ["1"],
        canGenerate: false,
        canValidate: false,
      }).success,
    ).toBe(false);
  });
});

describe("TechnicianMapper", () => {
  it("mapea autorizaciones, nombres de línea y permisos agregados", () => {
    const mapped = TechnicianMapper.toDomain(
      {
        id_user: 100,
        name: "Laura",
        email: "l@x.co",
        occupation: "technician",
        is_active: true,
        id_technician: 10,
        specialty: "Mecánica",
      },
      [
        { id_line: 1, can_generate: true, can_validate: true },
        { id_line: 2, can_generate: false, can_validate: true },
        { id_line: 9, can_generate: true, can_validate: true },
      ],
      [
        { id_line: 1, name: "Línea 1" },
        { id_line: 2, name: "Línea 2" },
      ],
      2,
      5,
    );
    expect(mapped).toMatchObject({
      id: "10",
      lineIds: ["1", "2", "9"],
      lineNames: ["Línea 1", "Línea 2"],
      canGenerate: false,
      canValidate: true,
      activePlans: 2,
      createdTasks: 5,
    });
  });

  it("sin autorizaciones concede ambos permisos por defecto", () => {
    const mapped = TechnicianMapper.toDomain(
      {
        id_user: 1,
        name: "X",
        email: "x@x.co",
        occupation: "technician",
        is_active: false,
        id_technician: 1,
        specialty: "S",
      },
      [],
      [],
      null,
      null,
    );
    expect(mapped.lineIds).toEqual([]);
    expect(mapped.canGenerate).toBe(true);
    expect(mapped.canValidate).toBe(true);
    expect(mapped.activePlans).toBeNull();
    expect(mapped.createdTasks).toBeNull();
  });
});

describe("casos de uso de técnicos", () => {
  function fakeRepo() {
    return {
      createTechnician: vi.fn(async () => makeTechnician()),
      updateTechnician: vi.fn(async () => makeTechnician()),
      deleteTechnician: vi.fn(async () => {}),
      getTechnicianById: vi.fn(async () => makeTechnician()),
      getAllTechnicians: vi.fn(async () => [makeTechnician()]),
    };
  }

  it("delega y valida antes de crear o actualizar", async () => {
    const repo = fakeRepo();
    const useCases = createTechnicianUseCases(repo);
    expect(await useCases.getTechnicians()).toEqual([makeTechnician()]);
    expect(await useCases.getTechnician("10")).toEqual(makeTechnician());
    await useCases.deleteTechnician("10");
    expect(repo.deleteTechnician).toHaveBeenCalledWith("10");

    await useCases.createTechnician({
      name: " Laura ",
      email: "LAURA@X.CO",
      specialty: "Mecánica",
      password: "secreta123",
      lineIds: ["1"],
      canGenerate: true,
      canValidate: false,
    });
    expect(repo.createTechnician).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Laura",
        email: "laura@x.co",
        canValidate: false,
      }),
    );
    expect(() =>
      useCases.createTechnician({
        name: "X",
        email: "x@x.co",
        specialty: "S",
        password: "secreta123",
        lineIds: ["1"],
        canGenerate: false,
        canValidate: false,
      }),
    ).toThrow(ValidationError);
    await useCases.updateTechnician({ id: "10", isActive: false });
    expect(repo.updateTechnician).toHaveBeenCalledWith({ id: "10", isActive: false });
    expect(() => useCases.updateTechnician({ id: "10" })).toThrow(
      ValidationError,
    );
    expect(repo.createTechnician).toHaveBeenCalledTimes(1);
  });
});

describe("TechnicianService", () => {
  it("lista técnicos con autorizaciones, planes activos y tareas creadas", async () => {
    const { service } = createTechnicianService();
    const technicians = await service.getAllTechnicians();
    expect(technicians).toHaveLength(2);
    const laura = technicians.find((item) => item.id === "10")!;
    expect(laura).toMatchObject({
      name: "Laura Técnica",
      specialty: "Mecánica",
      isActive: true,
      lineIds: ["1", "2"],
      lineNames: ["Línea 1", "Línea 2"],
      canGenerate: false,
      canValidate: true,
      activePlans: 2,
      createdTasks: 2,
    });
    const pedro = technicians.find((item) => item.id === "11")!;
    expect(pedro).toMatchObject({
      lineIds: [],
      lineNames: [],
      canGenerate: true,
      canValidate: true,
      activePlans: 1,
      createdTasks: 1,
    });
  });

  it("tolera fallos de autorizaciones, planes y tareas devolviendo valores vacíos o nulos", async () => {
    const { service } = createTechnicianService(
      createBackend({
        failAuthorizations: true,
        failPlans: true,
        failTasks: true,
      }),
    );
    const technicians = await service.getAllTechnicians();
    for (const technician of technicians) {
      expect(technician.lineIds).toEqual([]);
      expect(technician.activePlans).toBeNull();
      expect(technician.createdTasks).toBe(0);
      expect(technician.canGenerate).toBe(true);
    }
  });

  it("tolera fallo parcial por línea al cargar tareas", async () => {
    const backend = createBackend();
    const { service, http } = createTechnicianService(backend);
    const originalGet = http.get.getMockImplementation()!;
    http.get.mockImplementation(async (url: string) => {
      if (url === "/lines/2/tasks?limit=200") throw new Error("sin acceso");
      return originalGet(url);
    });
    const technicians = await service.getAllTechnicians();
    expect(technicians.find((item) => item.id === "10")?.createdTasks).toBe(1);
  });

  it("crea técnico con autorizaciones por línea usando permisos por defecto", async () => {
    const backend = createBackend();
    backend.plans = [];
    backend.tasksByLine = {};
    const { service, http } = createTechnicianService(backend);
    const created = await service.createTechnician({
      name: "Nuevo Técnico",
      email: "nuevo@x.co",
      specialty: "Electrónica",
      password: "secreta123",
      lineIds: ["1", "2"],
    });
    expect(http.post).toHaveBeenCalledWith(
      "/users",
      {
        name: "Nuevo Técnico",
        email: "nuevo@x.co",
        password: "secreta123",
        occupation: "technician",
        specialty: "Electrónica",
      },
      true,
    );
    expect(http.put).toHaveBeenCalledWith(
      "/lines/1/authorizations/99",
      { can_generate: true, can_validate: true },
      true,
    );
    expect(http.put).toHaveBeenCalledWith(
      "/lines/2/authorizations/99",
      { can_generate: true, can_validate: true },
      true,
    );
    expect(created.id).toBe("99");
    expect(created.lineIds).toEqual(["1", "2"]);
    expect(created.canGenerate).toBe(true);
    expect(created.canValidate).toBe(true);
  });

  it("crea técnico sin líneas sin llamar a autorizaciones y respeta permisos false", async () => {
    const backend = createBackend();
    backend.plans = [];
    backend.tasksByLine = {};
    const { service, http } = createTechnicianService(backend);
    await service.createTechnician({
      name: "Solo",
      email: "solo@x.co",
      specialty: "S",
      password: "secreta123",
    });
    expect(http.put).not.toHaveBeenCalled();

    await service.createTechnician({
      name: "Generador",
      email: "g@x.co",
      specialty: "S",
      password: "secreta123",
      lineIds: ["1"],
      canGenerate: true,
      canValidate: false,
    });
    expect(http.put).toHaveBeenCalledWith(
      "/lines/1/authorizations/100",
      { can_generate: true, can_validate: false },
      true,
    );
  });

  it("sincroniza autorizaciones por línea con permisos independientes", async () => {
    const backend = createBackend();
    backend.plans = [];
    backend.tasksByLine = {};
    const { service, http } = createTechnicianService(backend);
    const updated = await service.updateTechnician({
      id: "10",
      authorizations: [
        { lineId: "1", canGenerate: true, canValidate: true },
        { lineId: "2", canGenerate: true, canValidate: true },
        { lineId: "3", canGenerate: true, canValidate: false },
      ],
    });
    // Línea 1 ya tenía ambos permisos: no se reescribe.
    expect(http.put).not.toHaveBeenCalledWith(
      "/lines/1/authorizations/10",
      expect.anything(),
      true,
    );
    // Línea 2 actualiza generación.
    expect(http.put).toHaveBeenCalledWith(
      "/lines/2/authorizations/10",
      { can_generate: true, can_validate: true },
      true,
    );
    // Línea 3 se añade solo con generación.
    expect(http.put).toHaveBeenCalledWith(
      "/lines/3/authorizations/10",
      { can_generate: true, can_validate: false },
      true,
    );
    expect(updated.lineIds.sort()).toEqual(["1", "2", "3"]);
    expect(updated.authorizations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ lineId: "2", canGenerate: true, canValidate: true }),
        expect.objectContaining({ lineId: "3", canGenerate: true, canValidate: false }),
      ]),
    );
  });

  it("actualiza datos y sincroniza autorizaciones: añade, actualiza y elimina", async () => {
    const backend = createBackend();
    backend.plans = [];
    backend.tasksByLine = {};
    const { service, http } = createTechnicianService(backend);
    const updated = await service.updateTechnician({
      id: "10",
      name: "Laura Editada",
      isActive: false,
      lineIds: ["2", "3"],
      canGenerate: true,
      canValidate: false,
    });
    expect(http.patch).toHaveBeenCalledWith(
      "/users/100",
      { name: "Laura Editada", is_active: false },
      true,
    );
    // línea 1 se elimina (ya no está en el destino)
    expect(http.delete).toHaveBeenCalledWith(
      "/lines/1/authorizations/10",
      true,
    );
    // línea 2 cambia de permisos
    expect(http.put).toHaveBeenCalledWith(
      "/lines/2/authorizations/10",
      { can_generate: true, can_validate: false },
      true,
    );
    // línea 3 se añade
    expect(http.put).toHaveBeenCalledWith(
      "/lines/3/authorizations/10",
      { can_generate: true, can_validate: false },
      true,
    );
    expect(updated.name).toBe("Laura Editada");
    expect(updated.isActive).toBe(false);
    expect(updated.lineIds.sort()).toEqual(["2", "3"]);
  });

  it("no reescribe autorizaciones que no cambiaron", async () => {
    const { service, http } = createTechnicianService();
    await service.updateTechnician({
      id: "10",
      lineIds: ["1", "2"],
      canGenerate: true,
      canValidate: true,
    });
    expect(http.put).toHaveBeenCalledTimes(1);
    expect(http.put).toHaveBeenCalledWith(
      "/lines/2/authorizations/10",
      { can_generate: true, can_validate: true },
      true,
    );
    expect(http.delete).not.toHaveBeenCalled();
  });

  it("si no se envía lineIds no sincroniza autorizaciones", async () => {
    const { service, http } = createTechnicianService();
    await service.updateTechnician({ id: "10", specialty: "Nueva" });
    expect(http.patch).toHaveBeenCalledWith(
      "/users/100",
      { specialty: "Nueva" },
      true,
    );
    expect(http.put).not.toHaveBeenCalled();
    expect(http.delete).not.toHaveBeenCalled();
  });

  it("da de baja desactivando la cuenta", async () => {
    const { service, http } = createTechnicianService();
    await service.deleteTechnician("10");
    expect(http.patch).toHaveBeenCalledWith(
      "/users/100",
      { is_active: false },
      true,
    );
  });

  it("lanza error si el técnico no existe", async () => {
    const { service } = createTechnicianService();
    await expect(service.getTechnicianById("999")).rejects.toThrow(
      "Técnico no encontrado",
    );
    await expect(
      service.updateTechnician({ id: "999", name: "X" }),
    ).rejects.toThrow("Técnico no encontrado");
  });
});

describe("technicianHooks", () => {
  it("useTechnicians consulta y useCreateTechnician invalida técnicos y dashboard", async () => {
    vi.spyOn(technicianUseCases, "getTechnicians").mockResolvedValue([
      makeTechnician(),
    ]);
    vi.spyOn(technicianUseCases, "createTechnician").mockResolvedValue(
      makeTechnician(),
    );
    const list = renderHookWithQuery(() => useTechnicians());
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    const create = renderHookWithQuery(() => useCreateTechnician(), {
      client: list.client,
    });
    const invalidate = vi.spyOn(list.client, "invalidateQueries");
    await create.result.current.mutateAsync({
      name: "X",
      email: "x@x.co",
      specialty: "S",
      password: "secreta123",
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["technicians"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["dashboard"] });
  });
});

describe("TechnicianFormModal", () => {
  beforeEach(() => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1", name: "Línea 1" }),
      makeLine({ id: "2", name: "Línea 2" }),
    ]);
  });

  it("valida campos obligatorios y la regla de permisos por línea", async () => {
    const createSpy = vi.spyOn(technicianUseCases, "createTechnician");
    const user = userEvent.setup();
    renderWithProviders(
      <TechnicianFormModal open technician={null} onClose={() => {}} />,
    );
    await user.click(
      await screen.findByRole("button", { name: "Crear técnico" }),
    );
    expect(await screen.findByText("El nombre del técnico es obligatorio.")).toBeInTheDocument();
    expect(screen.getByText("La especialidad es obligatoria.")).toBeInTheDocument();
    expect(screen.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeInTheDocument();

    await screen.findByText("Línea 1");
    await user.type(screen.getByLabelText(/Nombre completo/), "Nuevo");
    await user.type(screen.getByLabelText(/Correo electrónico/), "n@x.co");
    await user.type(screen.getByLabelText(/Especialidad/), "Mecánica");
    await user.type(screen.getByLabelText(/Contraseña/), "secreta123");
    await user.click(
      screen.getByRole("checkbox", { name: "Autorizar Línea 1" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Generar en Línea 1" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Validar en Línea 1" }),
    );
    await user.click(screen.getByRole("button", { name: "Crear técnico" }));
    expect(
      await screen.findByText(
        "Debe concederse al menos un permiso (generar o validar) al autorizar líneas.",
      ),
    ).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("crea técnico con permisos independientes por línea", async () => {
    const createSpy = vi
      .spyOn(technicianUseCases, "createTechnician")
      .mockResolvedValue(makeTechnician());
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <TechnicianFormModal open technician={null} onClose={onClose} />,
    );
    await screen.findByText("Línea 1");
    await user.type(screen.getByLabelText(/Nombre completo/), "Nuevo");
    await user.type(screen.getByLabelText(/Correo electrónico/), "n@x.co");
    await user.type(screen.getByLabelText(/Especialidad/), "Eléctrica");
    await user.type(screen.getByLabelText(/Contraseña/), "secreta123");
    await user.click(
      screen.getByRole("checkbox", { name: "Autorizar Línea 1" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Generar en Línea 1" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Autorizar Línea 2" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "Validar en Línea 2" }),
    );
    await user.click(screen.getByRole("button", { name: "Crear técnico" }));
    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        name: "Nuevo",
        email: "n@x.co",
        specialty: "Eléctrica",
        password: "secreta123",
        authorizations: [
          { lineId: "1", canGenerate: false, canValidate: true },
          { lineId: "2", canGenerate: true, canValidate: false },
        ],
      }),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      title: "Técnico creado",
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("edita técnico, omite contraseña vacía y muestra error del servidor", async () => {
    const technician = makeTechnician({
      id: "10",
      name: "Laura",
      email: "laura@x.co",
      specialty: "Mecánica",
      lineIds: ["1"],
      authorizations: [
        {
          lineId: "1",
          lineName: "Línea 1",
          canGenerate: true,
          canValidate: true,
        },
      ],
      canGenerate: true,
      canValidate: true,
      isActive: true,
    });
    const updateSpy = vi
      .spyOn(technicianUseCases, "updateTechnician")
      .mockRejectedValueOnce(new AppError("X", "Error al guardar"));
    const user = userEvent.setup();
    renderWithProviders(
      <TechnicianFormModal open technician={technician} onClose={() => {}} />,
    );
    await screen.findByText("Línea 2");
    await user.click(screen.getByRole("checkbox", { name: /Cuenta activa/ }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Error al guardar");
    expect(updateSpy).toHaveBeenCalledWith({
      id: "10",
      name: "Laura",
      email: "laura@x.co",
      specialty: "Mecánica",
      isActive: false,
      authorizations: [
        { lineId: "1", canGenerate: true, canValidate: true },
      ],
    });
  });
});

describe("TechnicianDetailModal", () => {
  it("no renderiza sin id", () => {
    renderWithProviders(
      <TechnicianDetailModal technicianId={null} onClose={() => {}} />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra permisos, líneas y métricas nulas", async () => {
    vi.spyOn(technicianUseCases, "getTechnician").mockResolvedValue(
      makeTechnician({
        name: "Laura Detalle",
        lineNames: ["Línea 1"],
        authorizations: [],
        canGenerate: true,
        canValidate: false,
        activePlans: null,
        createdTasks: 4,
      }),
    );
    renderWithProviders(
      <TechnicianDetailModal technicianId="10" onClose={() => {}} />,
    );
    expect(await screen.findByRole("dialog", { name: "Laura Detalle" })).toBeInTheDocument();
    expect(screen.getByText("Puede generar")).toBeInTheDocument();
    expect(screen.queryByText("Puede validar")).not.toBeInTheDocument();
    expect(screen.getByText("Línea 1")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("muestra Sin permisos cuando ambos están desactivados", async () => {
    vi.spyOn(technicianUseCases, "getTechnician").mockResolvedValue(
      makeTechnician({
        authorizations: [],
        lineIds: [],
        canGenerate: false,
        canValidate: false,
        lineNames: [],
      }),
    );
    renderWithProviders(
      <TechnicianDetailModal technicianId="10" onClose={() => {}} />,
    );
    expect(await screen.findByText("Sin permisos")).toBeInTheDocument();
    expect(screen.getByText("Sin líneas autorizadas")).toBeInTheDocument();
  });

  it("muestra error y reintenta", async () => {
    vi.spyOn(technicianUseCases, "getTechnician")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makeTechnician({ name: "Recuperado" }));
    const user = userEvent.setup();
    renderWithProviders(
      <TechnicianDetailModal technicianId="10" onClose={() => {}} />,
    );
    expect(
      await screen.findByText("No fue posible obtener el detalle del técnico."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("dialog", { name: "Recuperado" })).toBeInTheDocument();
  });
});

describe("TechnicianPage", () => {
  const technicians = [
    makeTechnician({
      id: "10",
      name: "Laura",
      specialty: "Mecánica",
      email: "laura@x.co",
      lineIds: ["1"],
      lineNames: ["Línea 1"],
      activePlans: 2,
      createdTasks: 3,
    }),
    makeTechnician({
      id: "11",
      name: "Pedro",
      specialty: "Eléctrica",
      email: "pedro@x.co",
      lineIds: ["2"],
      lineNames: ["Línea 2"],
      activePlans: null,
      createdTasks: 1,
      isActive: false,
    }),
  ];

  it("lista técnicos, filtra por búsqueda, especialidad y línea", async () => {
    vi.spyOn(technicianUseCases, "getTechnicians").mockResolvedValue(technicians);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<TechnicianPage />, { path: "/technicians" });
    expect(await screen.findByText("Laura")).toBeInTheDocument();
    expect(screen.getByText("Pedro")).toBeInTheDocument();
    expect(screen.getByText("2 de 2")).toBeInTheDocument();
    expect(screen.getByText("Inactivo")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();

    await user.type(screen.getByRole("searchbox", { name: "Buscar técnicos" }), "eléctrica");
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
    expect(screen.getByText("Pedro")).toBeInTheDocument();

    await user.clear(screen.getByRole("searchbox"));
    await user.selectOptions(
      screen.getByLabelText("Filtrar por especialidad"),
      "Mecánica",
    );
    expect(screen.getByText("Laura")).toBeInTheDocument();
    expect(screen.queryByText("Pedro")).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Filtrar por especialidad"), "");
    await user.selectOptions(screen.getByLabelText("Filtrar por línea autorizada"), "2");
    expect(screen.getByText("Pedro")).toBeInTheDocument();
  });

  it("como admin permite editar y dar de baja con confirmación", async () => {
    vi.spyOn(technicianUseCases, "getTechnicians").mockResolvedValue(technicians);
    vi.spyOn(technicianUseCases, "getTechnician").mockResolvedValue(technicians[0]!);
    const deleteSpy = vi
      .spyOn(technicianUseCases, "deleteTechnician")
      .mockResolvedValue(undefined);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<TechnicianPage />, { path: "/technicians" });
    await screen.findByText("Laura");
    expect(screen.getByRole("button", { name: "Nuevo técnico" })).toBeInTheDocument();

    await user.click(screen.getByText("Laura"));
    expect(await screen.findByRole("dialog", { name: "Laura" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    await user.click(screen.getAllByRole("button", { name: "Editar técnico" })[0]!);
    expect(
      await screen.findByRole("dialog", { name: "Editar técnico" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    const deleteButtons = screen.getAllByRole("button", {
      name: "Dar de baja técnico",
    });
    expect(deleteButtons).toHaveLength(1);
    await user.click(deleteButtons[0]!);
    await user.click(await screen.findByRole("button", { name: "Dar de baja" }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith("10"));
    expect(useToastStore.getState().toasts[0]?.title).toBe(
      "Técnico dado de baja",
    );
  });

  it("sin permiso de gestión no muestra acciones de alta/edición/baja", async () => {
    vi.spyOn(technicianUseCases, "getTechnicians").mockResolvedValue(technicians);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    renderWithProviders(<TechnicianPage />, { path: "/technicians" });
    expect(await screen.findByText("Laura")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nuevo técnico" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar técnico" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Dar de baja técnico" })).not.toBeInTheDocument();
  });

  it("muestra error de carga y reintenta", async () => {
    vi.spyOn(technicianUseCases, "getTechnicians")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(technicians);
    renderWithProviders(<TechnicianPage />, { path: "/technicians" });
    expect(
      await screen.findByText("No fue posible cargar el equipo técnico."),
    ).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Laura")).toBeInTheDocument();
  });

  it("ordena por especialidad, líneas, planes activos y tareas creadas", async () => {
    vi.spyOn(technicianUseCases, "getTechnicians").mockResolvedValue(
      technicians,
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<TechnicianPage />, { path: "/technicians" });
    await screen.findByText("Laura");
    for (const header of [
      "Técnico",
      "Especialidad",
      "Líneas autorizadas",
      "Planes activos",
      "Tareas creadas",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute(
        "aria-sort",
        header === "Técnico" ? "descending" : "ascending",
      );
    }
  });
});
