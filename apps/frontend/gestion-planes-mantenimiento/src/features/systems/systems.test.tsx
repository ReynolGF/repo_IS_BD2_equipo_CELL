import { beforeEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  evaluateSensorCriticality,
} from "./domain/rules/calculateCriticality";
import { SystemMapper, type EquipmentAPI } from "./infrastructure/mappers/SystemAPI";
import { SystemService } from "./infrastructure/services/SystemService";
import { createSystemUseCases } from "./application/systemUseCases";
import {
  createSystemSchema,
  systemFormSchema,
  updateSystemSchema,
} from "./application/schemas/system.schemas";
import { SystemFormModal } from "./presentation/components/SystemFormModal";
import { SystemDetailModal } from "./presentation/components/SystemDetailModal";
import { SystemCard } from "./presentation/components/SystemCard";
import { SystemsPage } from "./presentation/pages/SystemsPage";
import { systemUseCases } from "./composition";
import { lineUseCases } from "#/features/lines/composition";
import { renderWithProviders } from "#/test/render";
import { ValidationError } from "#/shared/errors/ValidationError";
import { AppError } from "#/shared/errors/AppError";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import {
  makeLine,
  makeSession,
  makeSystem,
  userForRole,
} from "#/test/factories";
import type { HttpClient } from "#/shared/http/httpClient";

function fakeHttp() {
  return {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(async () => ({ data: {} })),
    delete: vi.fn(async () => ({ data: undefined })),
    getBlob: vi.fn(),
  };
}

const equipmentApi = (overrides: Partial<EquipmentAPI> = {}): EquipmentAPI => ({
  id_equipment: 10,
  name: "Bomba",
  description: "Bomba principal",
  operational_status: "operational",
  status_date: "2026-06-01T10:00:00.000Z",
  line_ids: [1],
  ...overrides,
});

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
});

describe("evaluateSensorCriticality", () => {
  const evaluate = (temperature: number, vibration: number, pressure: number) =>
    evaluateSensorCriticality({ temperature, vibration, pressure });

  it("clasifica temperatura en límites exactos", () => {
    expect(evaluate(74.9, 0, 600).criticality).toBe("low");
    expect(evaluate(75, 0, 600).criticality).toBe("medium");
    expect(evaluate(89.9, 0, 600).criticality).toBe("medium");
    expect(evaluate(90, 0, 600).criticality).toBe("high");
  });

  it("clasifica vibración en límites exactos", () => {
    expect(evaluate(20, 0.1, 600).criticality).toBe("low");
    expect(evaluate(20, 4.4, 600).criticality).toBe("low");
    expect(evaluate(20, 4.5, 600).criticality).toBe("medium");
    expect(evaluate(20, 7.1, 600).criticality).toBe("medium");
    expect(evaluate(20, 7.1001, 600).criticality).toBe("high");
  });

  it("clasifica presión con zona normal 500-700 y zonas medias 400-500 / 700-800", () => {
    expect(evaluate(20, 0, 399.9).criticality).toBe("high");
    expect(evaluate(20, 0, 400).criticality).toBe("medium");
    expect(evaluate(20, 0, 499.9).criticality).toBe("medium");
    expect(evaluate(20, 0, 500).criticality).toBe("low");
    expect(evaluate(20, 0, 600).criticality).toBe("low");
    expect(evaluate(20, 0, 700).criticality).toBe("low");
    expect(evaluate(20, 0, 700.1).criticality).toBe("medium");
    expect(evaluate(20, 0, 800).criticality).toBe("medium");
    expect(evaluate(20, 0, 800.1).criticality).toBe("high");
  });

  it("devuelve la mayor severidad entre las tres magnitudes", () => {
    expect(evaluate(95, 8, 300)).toEqual({
      criticality: "high",
      note: null,
    });
    expect(evaluate(75, 0.5, 600).criticality).toBe("medium");
    expect(evaluate(10, 0.5, 520).criticality).toBe("low");
  });

  it("no calcula criticidad si falta alguna lectura y explica cuál falta", () => {
    expect(evaluateSensorCriticality({ vibration: 1, pressure: 600 })).toEqual({
      criticality: null,
      note: "Faltan lecturas de temperatura.",
    });
    expect(
      evaluateSensorCriticality({ temperature: 50, pressure: 600 }),
    ).toEqual({
      criticality: null,
      note: "Faltan lecturas de vibración.",
    });
    expect(
      evaluateSensorCriticality({ temperature: 50, vibration: 1 }),
    ).toEqual({
      criticality: null,
      note: "Faltan lecturas de presión.",
    });
    expect(evaluateSensorCriticality({})).toEqual({
      criticality: null,
      note: "Faltan lecturas de temperatura, vibración, presión.",
    });
  });

  it("trata el valor 0 como lectura válida y no como ausente", () => {
    expect(evaluate(0, 0, 0).criticality).toBe("high");
    expect(evaluate(0, 0, 600)).toEqual({ criticality: "low", note: null });
  });

  it("propiedades: con lecturas finitas siempre devuelve una criticidad válida y sin nota", () => {
    fc.assert(
      fc.property(
        fc.double({ min: -100, max: 2000, noNaN: true }),
        fc.double({ min: 0, max: 500, noNaN: true }),
        fc.double({ min: 0, max: 100000, noNaN: true }),
        (temperature, vibration, pressure) => {
          const result = evaluate(temperature, vibration, pressure);
          expect(["low", "medium", "high"]).toContain(result.criticality);
          expect(result.note).toBeNull();
        },
      ),
      { numRuns: 100 },
    );
  });

  it("propiedades: cualquier combinación con una métrica ausente devuelve null", () => {
    fc.assert(
      fc.property(
        fc.option(fc.integer({ min: 0, max: 100 }), { nil: undefined }),
        fc.option(fc.integer({ min: 0, max: 10 }), { nil: undefined }),
        fc.option(fc.integer({ min: 0, max: 1000 }), { nil: undefined }),
        (temperature, vibration, pressure) => {
          const snapshot = {
            ...(temperature !== undefined ? { temperature } : {}),
            ...(vibration !== undefined ? { vibration } : {}),
            ...(pressure !== undefined ? { pressure } : {}),
          };
          if (
            temperature !== undefined &&
            vibration !== undefined &&
            pressure !== undefined
          ) {
            expect(evaluateSensorCriticality(snapshot).criticality).not.toBeNull();
          } else {
            expect(evaluateSensorCriticality(snapshot).criticality).toBeNull();
            expect(evaluateSensorCriticality(snapshot).note).toMatch(/^Faltan lecturas/);
          }
        },
      ),
      { numRuns: 80 },
    );
  });
});

describe("schemas de sistemas", () => {
  it("createSystemSchema valida nombre, descripción y lineId opcional", () => {
    expect(
      createSystemSchema.parse({ name: " Bomba ", description: " Desc ", lineId: "1" }),
    ).toEqual({ name: "Bomba", description: "Desc", lineId: "1" });
    expect(createSystemSchema.safeParse({ name: "x" }).success).toBe(true);
    expect(createSystemSchema.safeParse({ name: "" }).success).toBe(false);
    expect(createSystemSchema.safeParse({ name: "x".repeat(151) }).success).toBe(false);
    expect(
      createSystemSchema.safeParse({ name: "x", description: "y".repeat(501) }).success,
    ).toBe(false);
    expect(createSystemSchema.safeParse({ name: "x", lineId: "0" }).success).toBe(false);
    expect(createSystemSchema.safeParse({ name: "x", extra: 1 }).success).toBe(false);
  });

  it("updateSystemSchema exige id, permite limpiar lineId con cadena vacía y algún cambio", () => {
    expect(updateSystemSchema.safeParse({ id: "10" }).success).toBe(false);
    expect(updateSystemSchema.safeParse({ id: "0", name: "x" }).success).toBe(false);
    expect(
      updateSystemSchema.parse({ id: "10", lineId: "" }),
    ).toEqual({ id: "10", lineId: "" });
    expect(updateSystemSchema.safeParse({ id: "10", lineId: "abc" }).success).toBe(false);
    expect(updateSystemSchema.safeParse({ id: "10", name: "x", extra: 1 }).success).toBe(false);
  });

  it("systemFormSchema exige lineId (vacío permitido) y todos los campos del formulario", () => {
    expect(
      systemFormSchema.parse({ name: "Bomba", description: "", lineId: "" }),
    ).toEqual({ name: "Bomba", description: "", lineId: "" });
    expect(systemFormSchema.safeParse({ name: "Bomba", description: "" }).success).toBe(false);
  });
});

describe("casos de uso de sistemas", () => {
  function fakeRepo() {
    return {
      createSystem: vi.fn(async () => makeSystem()),
      updateSystem: vi.fn(async () => makeSystem()),
      deleteSystem: vi.fn(async () => {}),
      getSystemById: vi.fn(async () => makeSystem()),
      getAllSystems: vi.fn(async () => [makeSystem()]),
    };
  }

  it("delega consultas y elimina", async () => {
    const repo = fakeRepo();
    const useCases = createSystemUseCases(repo);
    expect(await useCases.getSystems({ includeCriticality: false })).toEqual([
      makeSystem(),
    ]);
    expect(repo.getAllSystems).toHaveBeenCalledWith({ includeCriticality: false });
    expect(await useCases.getSystem("10")).toEqual(makeSystem());
    await useCases.deleteSystem("10");
    expect(repo.deleteSystem).toHaveBeenCalledWith("10");
  });

  it("valida creación y actualización antes de llamar al repositorio", async () => {
    const repo = fakeRepo();
    const useCases = createSystemUseCases(repo);
    await useCases.createSystem({ name: " Bomba ", description: "Desc" });
    expect(repo.createSystem).toHaveBeenCalledWith({
      name: "Bomba",
      description: "Desc",
    });
    expect(() => useCases.createSystem({ name: "" })).toThrow(ValidationError);
    await useCases.updateSystem({ id: "10", lineId: "" });
    expect(repo.updateSystem).toHaveBeenCalledWith({ id: "10", lineId: "" });
    expect(() => useCases.updateSystem({ id: "10" })).toThrow(ValidationError);
    expect(repo.createSystem).toHaveBeenCalledTimes(1);
    expect(repo.updateSystem).toHaveBeenCalledTimes(1);
  });
});

describe("SystemMapper", () => {
  it("resuelve nombres de líneas, estado y criticidad", () => {
    const mapped = SystemMapper.toDomain(
      equipmentApi({ line_ids: [1, 2, 9], operational_status: "faulty" }),
      [
        { id_line: 1, name: "Línea 1" },
        { id_line: 2, name: "Línea 2" },
      ],
      "high",
    );
    expect(mapped).toMatchObject({
      id: "10",
      lineId: "1",
      lineName: "Línea 1, Línea 2",
      lineIds: ["1", "2", "9"],
      lineNames: ["Línea 1", "Línea 2"],
      status: "in-risk",
      criticality: "high",
    });
    expect(mapped.statusUpdatedAt).toEqual(new Date("2026-06-01T10:00:00.000Z"));
  });

  it("maneja equipos sin líneas y mapea todos los estados", () => {
    const mapped = SystemMapper.toDomain(
      equipmentApi({ line_ids: [], operational_status: "stopped" }),
      [],
    );
    expect(mapped.lineId).toBe("");
    expect(mapped.lineName).toBe("Sin línea asignada");
    expect(mapped.lineNames).toEqual([]);
    expect(mapped.status).toBe("stoped");
    expect(mapped.criticality).toBeNull();
    expect(
      SystemMapper.toDomain(equipmentApi({ operational_status: "under_maintenance" }), []).status,
    ).toBe("in-risk");
    expect(
      SystemMapper.toDomain(equipmentApi({ operational_status: "operational" }), []).status,
    ).toBe("operative");
  });
});

describe("SystemService", () => {
  function createService(options: {
    equipmentById?: Record<string, EquipmentAPI>;
    list?: EquipmentAPI[];
    readings?: Record<string, Array<{ sensor_type: string; measured_at: string; value: number }>>;
    readingsError?: boolean;
  } = {}) {
    const http = fakeHttp();
    const list = options.list ?? [equipmentApi()];
    http.get.mockImplementation(async (url: string) => {
      if (url === "/equipment?limit=200") {
        return { data: { items: list, total: list.length, limit: 200, offset: 0 } };
      }
      if (url === "/lines?limit=200") {
        return {
          data: {
            items: [
              { id_line: 1, name: "Línea 1" },
              { id_line: 2, name: "Línea 2" },
            ],
            total: 2,
            limit: 200,
            offset: 0,
          },
        };
      }
      const readingsMatch = /^\/equipment\/(\d+)\/readings\?limit=300$/.exec(url);
      if (readingsMatch) {
        if (options.readingsError) throw new Error("sin acceso");
        const items = options.readings?.[readingsMatch[1]!] ?? [];
        return {
          data: { items, total: items.length, limit: 300, offset: 0 },
        };
      }
      const equipmentMatch = /^\/equipment\/(\d+)$/.exec(url);
      if (equipmentMatch) {
        const id = equipmentMatch[1]!;
        const found =
          options.equipmentById?.[id] ??
          list.find((item) => String(item.id_equipment) === id) ??
          equipmentApi({ id_equipment: Number(id) });
        return { data: found };
      }
      throw new Error(`URL inesperada ${url}`);
    });
    http.post.mockImplementation(async () => ({ data: equipmentApi({ id_equipment: 99 }) }));
    http.patch.mockImplementation(async (_url: string, body: Partial<EquipmentAPI>) => ({
      data: { ...equipmentApi({ id_equipment: 10 }), ...body },
    }));
    return { service: new SystemService(http as unknown as HttpClient), http };
  }

  it("crea el equipo, lo asocia a la línea si corresponde y devuelve el detalle", async () => {
    const { service, http } = createService({
      equipmentById: { "99": equipmentApi({ id_equipment: 99, name: "Nuevo" }) },
    });
    const created = await service.createSystem({
      name: "Nuevo",
      description: "Desc",
      lineId: "2",
    });
    expect(http.post).toHaveBeenCalledWith(
      "/equipment",
      { name: "Nuevo", description: "Desc" },
      true,
    );
    expect(http.put).toHaveBeenCalledWith("/lines/2/equipment/99", {});
    expect(created.id).toBe("99");
    expect(created.name).toBe("Nuevo");
  });

  it("no asocia línea al crear si no se indicó lineId", async () => {
    const { service, http } = createService();
    await service.createSystem({ name: "Sin línea" });
    expect(http.put).not.toHaveBeenCalled();
  });

  it("actualiza campos básicos y sincroniza la línea quitando las anteriores", async () => {
    const { service, http } = createService({
      equipmentById: {
        "10": equipmentApi({ id_equipment: 10, line_ids: [1, 2] }),
      },
    });
    await service.updateSystem({ id: "10", name: "Editado", lineId: "2" });
    expect(http.patch).toHaveBeenCalledWith(
      "/equipment/10",
      { name: "Editado" },
      true,
    );
    expect(http.delete).toHaveBeenCalledWith("/lines/1/equipment/10");
    expect(http.delete).not.toHaveBeenCalledWith("/lines/2/equipment/10");
    expect(http.put).toHaveBeenCalledWith("/lines/2/equipment/10", {});
  });

  it("al actualizar sin lineId no consulta ni modifica líneas", async () => {
    const { service, http } = createService();
    await service.updateSystem({ id: "10", description: "Solo desc" });
    expect(http.patch).toHaveBeenCalledWith(
      "/equipment/10",
      { description: "Solo desc" },
      true,
    );
    expect(http.delete).not.toHaveBeenCalled();
    expect(http.put).not.toHaveBeenCalled();
  });

  it("lineId vacío quita el equipo de todas sus líneas", async () => {
    const { service, http } = createService({
      equipmentById: {
        "10": equipmentApi({ id_equipment: 10, line_ids: [1, 2] }),
      },
    });
    await service.updateSystem({ id: "10", lineId: "" });
    expect(http.delete).toHaveBeenCalledWith("/lines/1/equipment/10");
    expect(http.delete).toHaveBeenCalledWith("/lines/2/equipment/10");
    expect(http.put).not.toHaveBeenCalled();
  });

  it("elimina equipo por id", async () => {
    const { service, http } = createService();
    await service.deleteSystem("10");
    expect(http.delete).toHaveBeenCalledWith("/equipment/10", true);
  });

  it("calcula criticidad desde la lectura más reciente por tipo y tolera fallos o datos faltantes", async () => {
    const readings = {
      "10": [
        { sensor_type: "temperature", measured_at: "2026-06-01T10:00:00Z", value: 40 },
        { sensor_type: "temperature", measured_at: "2026-06-01T09:00:00Z", value: 10 },
        { sensor_type: "vibration", measured_at: "2026-06-01T10:00:00Z", value: 1 },
        { sensor_type: "pressure", measured_at: "2026-06-01T10:00:00Z", value: 600 },
      ],
    };
    const { service } = createService({ readings });
    const system = await service.getSystemById("10");
    expect(system.criticality).toBe("low");

    const high = createService({
      readings: {
        "10": [
          { sensor_type: "temperature", measured_at: "x", value: 95 },
          { sensor_type: "vibration", measured_at: "x", value: 1 },
          { sensor_type: "pressure", measured_at: "x", value: 600 },
        ],
      },
    });
    expect((await high.service.getSystemById("10")).criticality).toBe("high");

    const partial = createService({
      readings: {
        "10": [
          { sensor_type: "temperature", measured_at: "x", value: 95 },
          { sensor_type: "vibration", measured_at: "x", value: 1 },
        ],
      },
    });
    expect((await partial.service.getSystemById("10")).criticality).toBeNull();

    const failing = createService({ readingsError: true });
    expect((await failing.service.getSystemById("10")).criticality).toBeNull();
  });

  it("getAllSystems respeta includeCriticality y calcula por equipo", async () => {
    const list = [
      equipmentApi({ id_equipment: 10, line_ids: [1] }),
      equipmentApi({ id_equipment: 11, line_ids: [2], name: "Motor" }),
    ];
    const { service, http } = createService({
      list,
      readings: {
        "10": [
          { sensor_type: "temperature", measured_at: "x", value: 95 },
          { sensor_type: "vibration", measured_at: "x", value: 1 },
          { sensor_type: "pressure", measured_at: "x", value: 600 },
        ],
        "11": [
          { sensor_type: "temperature", measured_at: "x", value: 20 },
          { sensor_type: "vibration", measured_at: "x", value: 1 },
          { sensor_type: "pressure", measured_at: "x", value: 600 },
        ],
      },
    });
    const systems = await service.getAllSystems();
    expect(systems.map((item) => item.criticality)).toEqual(["high", "low"]);

    http.get.mockClear();
    const withoutCriticality = await service.getAllSystems({
      includeCriticality: false,
    });
    expect(withoutCriticality.every((item) => item.criticality === null)).toBe(true);
    expect(
      http.get.mock.calls.some(([url]) => String(url).includes("/readings")),
    ).toBe(false);
  });
});

describe("SystemFormModal", () => {
  beforeEach(() => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1", name: "Línea 1" }),
      makeLine({ id: "2", name: "Línea 2" }),
    ]);
  });

  it("valida el nombre obligatorio antes de crear", async () => {
    const createSpy = vi.spyOn(systemUseCases, "createSystem");
    const user = userEvent.setup();
    renderWithProviders(<SystemFormModal open system={null} onClose={() => {}} />);
    await user.click(
      await screen.findByRole("button", { name: "Crear sistema" }),
    );
    expect(
      await screen.findByText("El nombre del sistema/equipo es obligatorio."),
    ).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("crea un sistema con la primera línea disponible y cierra con toast", async () => {
    const createSpy = vi
      .spyOn(systemUseCases, "createSystem")
      .mockResolvedValue(makeSystem({ name: "Bomba nueva" }));
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<SystemFormModal open system={null} onClose={onClose} />);
    await screen.findByLabelText(/Nombre/);
    await waitFor(() =>
      expect(screen.getByLabelText("Línea de producción")).toHaveValue("1"),
    );
    await user.type(screen.getByLabelText(/Nombre/), "Bomba nueva");
    await user.type(screen.getByLabelText(/Descripción/), "Detalle");
    await user.click(screen.getByRole("button", { name: "Crear sistema" }));
    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        name: "Bomba nueva",
        description: "Detalle",
        lineId: "1",
      }),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      tone: "success",
      title: "Sistema creado",
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("edita un sistema precargado, permite dejarlo sin línea y muestra errores del servidor", async () => {
    const updateSpy = vi
      .spyOn(systemUseCases, "updateSystem")
      .mockRejectedValueOnce(new AppError("X", "No se pudo guardar"));
    const system = makeSystem({
      id: "10",
      name: "Nombre original",
      description: "Desc original",
      lineId: "1",
    });
    const user = userEvent.setup();
    renderWithProviders(
      <SystemFormModal open system={system} onClose={() => {}} />,
    );
    const name = await screen.findByLabelText(/Nombre/);
    expect(name).toHaveValue("Nombre original");
    expect(screen.getByLabelText("Descripción")).toHaveValue("Desc original");
    await user.clear(name);
    await user.type(name, "Nombre editado");
    await user.selectOptions(screen.getByLabelText("Línea de producción"), "");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo guardar");
    expect(updateSpy).toHaveBeenCalledWith({
      id: "10",
      name: "Nombre editado",
      description: "Desc original",
      lineId: "",
    });
  });
});

describe("SystemDetailModal", () => {
  it("no se renderiza sin systemId", () => {
    renderWithProviders(
      <SystemDetailModal systemId={null} onClose={() => {}} />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra detalle, badges y enlace a sensores según permiso", async () => {
    vi.spyOn(systemUseCases, "getSystem").mockResolvedValue(
      makeSystem({
        name: "Bomba detalle",
        criticality: "high",
        lineNames: ["Línea 1", "Línea 2"],
      }),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    renderWithProviders(
      <SystemDetailModal systemId="10" onClose={() => {}} />,
      { path: "/systems" },
    );
    expect(await screen.findByText("Bomba detalle")).toBeInTheDocument();
    expect(screen.getByText("Bomba principal")).toBeInTheDocument();
    expect(screen.getByText("Línea 1, Línea 2")).toBeInTheDocument();
    expect(screen.getByText("Alta")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Ver lecturas de sensores/ }),
    ).toHaveAttribute("href", expect.stringContaining("/sensors"));
  });

  it("muestra error y reintenta la carga", async () => {
    vi.spyOn(systemUseCases, "getSystem")
      .mockRejectedValueOnce(new AppError("X", "No"))
      .mockResolvedValueOnce(makeSystem({ name: "Recuperado", criticality: null }));
    const user = userEvent.setup();
    renderWithProviders(
      <SystemDetailModal systemId="10" onClose={() => {}} />,
    );
    expect(
      await screen.findByText("No fue posible obtener el detalle del equipo."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Recuperado")).toBeInTheDocument();
    expect(screen.getByText("No disponible")).toBeInTheDocument();
  });
});

describe("SystemCard", () => {
  it("abre detalle con clic y teclado, sin propagar desde acciones", async () => {
    const onOpenDetail = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const user = userEvent.setup();
    const system = makeSystem({ id: "10", name: "Bomba" });
    renderWithProviders(
      <SystemCard
        system={system}
        canViewSensors={false}
        canManage
        onOpenDetail={onOpenDetail}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
      { path: "/systems" },
    );
    await screen.findByText("Bomba");
    await user.click(screen.getByRole("button", { name: "Ver detalle de Bomba" }));
    expect(onOpenDetail).toHaveBeenCalledWith("10");

    const card = screen.getByRole("button", { name: "Ver detalle de Bomba" });
    card.focus();
    await user.keyboard("{Enter}");
    expect(onOpenDetail).toHaveBeenCalledTimes(2);

    await user.click(screen.getByRole("button", { name: "Editar equipo" }));
    await user.click(screen.getByRole("button", { name: "Eliminar equipo" }));
    expect(onEdit).toHaveBeenCalledWith(system);
    expect(onDelete).toHaveBeenCalledWith(system);
    expect(onOpenDetail).toHaveBeenCalledTimes(2);
  });

  it("sin permiso de gestión ni sensores no muestra acciones ni enlaces", async () => {
    renderWithProviders(
      <SystemCard
        system={makeSystem({ criticality: null })}
        canViewSensors={false}
        canManage={false}
        onOpenDetail={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
      { path: "/systems" },
    );
    expect(await screen.findByText("Bomba centrífuga")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar equipo" })).not.toBeInTheDocument();
    expect(screen.queryByText("Criticidad")).not.toBeInTheDocument();
  });

  it("muestra enlace a sensores si el rol puede verlos y no propaga el clic", async () => {
    const onOpenDetail = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <SystemCard
        system={makeSystem()}
        canViewSensors
        canManage={false}
        onOpenDetail={onOpenDetail}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
      { path: "/systems" },
    );
    const link = await screen.findByRole("link", {
      name: /Ver lecturas de sensores/,
    });
    expect(link).toHaveAttribute("href", expect.stringContaining("/sensors"));
    await user.click(link);
    expect(onOpenDetail).not.toHaveBeenCalled();
  });
});

describe("SystemsPage", () => {
  const systems = [
    makeSystem({
      id: "10",
      name: "Bomba A",
      lineId: "1",
      lineName: "Línea 1",
      status: "operative",
      criticality: "low",
    }),
    makeSystem({
      id: "11",
      name: "Motor B",
      lineId: "2",
      lineName: "Línea 2",
      status: "in-risk",
      criticality: "high",
    }),
    makeSystem({
      id: "12",
      name: "Compresor C",
      lineId: "2",
      lineName: "Línea 2",
      status: "stoped",
      criticality: "medium",
    }),
  ];

  it("carga sistemas, muestra estadísticas y filtra por texto, línea, estado y criticidad", async () => {
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue(systems);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<SystemsPage />, { path: "/systems" });
    expect(await screen.findByText("Bomba A")).toBeInTheDocument();
    expect(systemUseCases.getSystems).toHaveBeenCalledWith({
      includeCriticality: true,
    });
    expect(screen.getByText("3 de 3")).toBeInTheDocument();

    await user.type(screen.getByRole("searchbox", { name: "Buscar equipos" }), "motor");
    expect(screen.getByText("1 de 3")).toBeInTheDocument();
    expect(screen.getByText("Motor B")).toBeInTheDocument();
    expect(screen.queryByText("Bomba A")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(screen.getByText("3 de 3")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText("Filtrar por estado operativo"),
      "stoped",
    );
    expect(screen.getByText("Compresor C")).toBeInTheDocument();
    expect(screen.queryByText("Bomba A")).not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText("Filtrar por criticidad"),
      "high",
    );
    expect(screen.getByText("Sin equipos para esos filtros")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText("Filtrar por estado operativo"),
      "",
    );
    expect(screen.getByText("Motor B")).toBeInTheDocument();
  });

  it("como operario no solicita criticidad y no muestra gestión", async () => {
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue(
      systems.map((item) => ({ ...item, criticality: null })),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    renderWithProviders(<SystemsPage />, { path: "/systems" });
    expect(await screen.findByText("Bomba A")).toBeInTheDocument();
    expect(systemUseCases.getSystems).toHaveBeenCalledWith({
      includeCriticality: false,
    });
    expect(screen.queryByRole("button", { name: "Nuevo sistema" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Filtrar por criticidad")).not.toBeInTheDocument();
  });

  it("muestra error de carga y permite reintentar", async () => {
    vi.spyOn(systemUseCases, "getSystems")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(systems);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<SystemsPage />, { path: "/systems" });
    expect(
      await screen.findByText("No fue posible cargar los sistemas y equipos."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Bomba A")).toBeInTheDocument();
  });

  it("permite crear y eliminar un sistema con confirmación", async () => {
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue(systems);
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1" }),
    ]);
    const deleteSpy = vi
      .spyOn(systemUseCases, "deleteSystem")
      .mockResolvedValue(undefined);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<SystemsPage />, { path: "/systems" });
    await user.click(await screen.findByRole("button", { name: "Nuevo sistema" }));
    expect(
      await screen.findByRole("dialog", { name: "Nuevo sistema o equipo" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    const deleteButtons = await screen.findAllByRole("button", {
      name: "Eliminar equipo",
    });
    await user.click(deleteButtons[0]!);
    expect(
      await screen.findByText('¿Eliminar "Bomba A"?'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith("10"));
    expect(useToastStore.getState().toasts[0]?.title).toBe("Sistema eliminado");
  });
});

describe("helpers de prueba", () => {
  it("makeLine sigue disponible para fixtures de otras suites", () => {
    expect(makeLine().name).toBe("Línea 1");
  });
});
