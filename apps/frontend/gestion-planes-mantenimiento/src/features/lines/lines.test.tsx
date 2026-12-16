import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { z } from "zod";
import { LineMapper, type LineAPI } from "./infrastructure/mappers/LineAPI";
import { LineService } from "./infrastructure/services/LineService";
import { createLineUseCases } from "./application/lineUseCases";
import {
  createLineSchema,
  updateLineSchema,
} from "./application/schemas/line.schemas";
import { LineFormModal } from "./presentation/components/LineFormModal";
import { LineDetailModal } from "./presentation/components/LineDetailModal";
import { LinesPage } from "./presentation/pages/LinesPage";
import { lineUseCases } from "./composition";
import { useCreateLine, useLines } from "./presentation/hooks/lineHooks";
import { renderHookWithQuery, renderWithProviders } from "#/test/render";
import { ValidationError } from "#/shared/errors/ValidationError";
import { AppError } from "#/shared/errors/AppError";
import { ApiError } from "#/shared/errors/ApiError";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import { makeLine, makeSession, userForRole } from "#/test/factories";
import type { HttpClient } from "#/shared/http/httpClient";
import type { Line } from "./domain/models/Line";

const lineApi = (overrides: Partial<LineAPI> = {}): LineAPI => ({
  id_line: 1,
  name: "Línea 1",
  production_process: "Envasado",
  equipment: [
    {
      id_equipment: 10,
      name: "Bomba",
      description: null,
      operational_status: "operational",
      status_date: "2026-06-01T10:00:00.000Z",
    },
    {
      id_equipment: 11,
      name: "Motor",
      description: null,
      operational_status: "under_maintenance",
      status_date: "2026-06-01T10:00:00.000Z",
    },
    {
      id_equipment: 12,
      name: "Compresor",
      description: null,
      operational_status: "faulty",
      status_date: "2026-06-01T10:00:00.000Z",
    },
    {
      id_equipment: 13,
      name: "Banda",
      description: null,
      operational_status: "stopped",
      status_date: "2026-06-01T10:00:00.000Z",
    },
  ],
  ...overrides,
});

function fakeHttp() {
  return {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(async () => ({ data: undefined })),
    getBlob: vi.fn(),
  };
}

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
});

describe("schemas de líneas", () => {
  it("createLineSchema recorta espacios y exige nombre y proceso dentro de límites", () => {
    expect(
      createLineSchema.parse({ name: "  Línea A  ", process: "  Envasado " }),
    ).toEqual({ name: "Línea A", process: "Envasado" });
    expect(createLineSchema.safeParse({ name: "", process: "x" }).success).toBe(false);
    expect(createLineSchema.safeParse({ name: "x", process: "" }).success).toBe(false);
    expect(createLineSchema.safeParse({ name: "x".repeat(151), process: "x" }).success).toBe(false);
    expect(createLineSchema.safeParse({ name: "x", process: "x".repeat(256) }).success).toBe(false);
    expect(createLineSchema.safeParse({ name: "x", process: "y", extra: 1 }).success).toBe(false);
    expect(createLineSchema.safeParse({ name: "x".repeat(150), process: "y".repeat(255) }).success).toBe(true);
  });

  it("updateLineSchema exige id positivo, al menos un campo editable y rechaza campos extra", () => {
    expect(updateLineSchema.safeParse({ id: "1" }).success).toBe(false);
    expect(updateLineSchema.safeParse({ id: "0", name: "x" }).success).toBe(false);
    expect(updateLineSchema.safeParse({ id: "1", name: "Nueva" }).success).toBe(true);
    expect(updateLineSchema.safeParse({ id: "1", process: "Proceso" }).success).toBe(true);
    expect(updateLineSchema.safeParse({ id: "1", name: "x", other: "y" }).success).toBe(false);
  });
});

describe("casos de uso de líneas", () => {
  function fakeRepo() {
    return {
      createLine: vi.fn(async () => makeLine()),
      updateLine: vi.fn(async () => makeLine()),
      deleteLine: vi.fn(async () => {}),
      getLineById: vi.fn(async () => makeLine()),
      getAllLines: vi.fn(async () => [makeLine()]),
    };
  }

  it("delega consultas y elimina sin validación adicional", async () => {
    const repo = fakeRepo();
    const useCases = createLineUseCases(repo);
    expect(await useCases.getLines()).toEqual([makeLine()]);
    expect(await useCases.getLine("5")).toEqual(makeLine());
    await useCases.deleteLine("5");
    expect(repo.getAllLines).toHaveBeenCalled();
    expect(repo.getLineById).toHaveBeenCalledWith("5");
    expect(repo.deleteLine).toHaveBeenCalledWith("5");
  });

  it("valida creación y actualización antes de llamar al repositorio", async () => {
    const repo = fakeRepo();
    const useCases = createLineUseCases(repo);
    await useCases.createLine({ name: " Línea ", process: " Proceso " });
    expect(repo.createLine).toHaveBeenCalledWith({
      name: "Línea",
      process: "Proceso",
    });
    expect(() => useCases.createLine({ name: "", process: "x" })).toThrow(
      ValidationError,
    );
    await expect(
      useCases.updateLine({ id: "1", name: "x" }),
    ).resolves.toEqual(makeLine());
    expect(repo.updateLine).toHaveBeenCalledWith({ id: "1", name: "x" });
    expect(() => useCases.updateLine({ id: "1" })).toThrow(ValidationError);
    expect(repo.createLine).toHaveBeenCalledTimes(1);
    expect(repo.updateLine).toHaveBeenCalledTimes(1);
  });
});

describe("LineMapper", () => {
  it("mapea estados operativos, cuenta equipos y riesgo, y respeta planes/cumplimiento", () => {
    const mapped = LineMapper.toDomain(lineApi(), 3, 66);
    expect(mapped.id).toBe("1");
    expect(mapped.equipment.map((item) => item.status)).toEqual([
      "operative",
      "in-risk",
      "in-risk",
      "stoped",
    ]);
    expect(mapped.equipmentCount).toBe(4);
    expect(mapped.atRiskCount).toBe(3);
    expect(mapped.activePlans).toBe(3);
    expect(mapped.compliance).toBe(66);
  });

  it("usa valores por defecto con equipos vacíos", () => {
    const mapped = LineMapper.toDomain(lineApi({ equipment: [] }));
    expect(mapped.equipmentCount).toBe(0);
    expect(mapped.atRiskCount).toBe(0);
    expect(mapped.activePlans).toBe(0);
    expect(mapped.compliance).toBe(0);
  });
});

describe("LineService", () => {
  function createService(overrides: {
    linesById?: Record<string, LineAPI>;
    list?: LineAPI[];
    plans?: Array<{ id_plan: number; id_line: number; status: string }>;
    operatorsPlans?: Array<{ line: { id_line: number }; plans: Array<{ plan: { id_plan: number; id_line: number; status: string } }> }>;
    interventions?: Record<string, Array<{ result: string }>>;
    plansError?: unknown;
    interventionsError?: boolean;
  } = {}) {
    const http = fakeHttp();
    const line = lineApi();
    const lines = overrides.list ?? [line];
    http.get.mockImplementation(async (url: string) => {
      if (url === "/lines?limit=200") {
        return {
          data: { items: lines, total: lines.length, limit: 200, offset: 0 },
        };
      }
      if (url === "/plans?limit=200") {
        if (overrides.plansError) throw overrides.plansError;
        const plans = overrides.plans ?? [];
        return {
          data: { items: plans, total: plans.length, limit: 200, offset: 0 },
        };
      }
      if (url === "/operators/me/plans") {
        return { data: overrides.operatorsPlans ?? [] };
      }
      if (url.startsWith("/lines/")) {
        const id = url.split("/")[2] ?? "1";
        const current = overrides.linesById?.[id] ?? lines.find((item) => String(item.id_line) === id) ?? line;
        return { data: current };
      }
      const match = /^\/plans\/(\d+)\/interventions$/.exec(url);
      if (match) {
        if (overrides.interventionsError) throw new AppError("X", "fallo");
        return { data: overrides.interventions?.[match[1]!] ?? [] };
      }
      throw new Error(`URL inesperada ${url}`);
    });
    http.post.mockImplementation(async (_url: string, body: { name: string; production_process: string }) => ({
      data: lineApi({ name: body.name, production_process: body.production_process }),
    }));
    http.patch.mockImplementation(async (_url: string, body: Partial<LineAPI> & { production_process?: string }) => ({
      data: { ...line, ...body, production_process: body.production_process ?? line.production_process },
    }));
    return { service: new LineService(http as unknown as HttpClient), http };
  }

  it("crea una línea enviando el contrato de la API y mapea la respuesta", async () => {
    const { service, http } = createService();
    const created = await service.createLine({ name: "Nueva", process: "Proceso" });
    expect(http.post).toHaveBeenCalledWith(
      "/lines",
      { name: "Nueva", production_process: "Proceso" },
      true,
    );
    expect(created.name).toBe("Nueva");
    expect(created.process).toBe("Proceso");
  });

  it("actualiza solo los campos enviados y elimina por id", async () => {
    const { service, http } = createService();
    await service.updateLine({ id: "1", name: "Solo nombre" });
    expect(http.patch).toHaveBeenCalledWith(
      "/lines/1",
      { name: "Solo nombre" },
      true,
    );
    await service.updateLine({ id: "1", process: "Solo proceso" });
    expect(http.patch).toHaveBeenLastCalledWith(
      "/lines/1",
      { production_process: "Solo proceso" },
      true,
    );
    await service.deleteLine("1");
    expect(http.delete).toHaveBeenCalledWith("/lines/1", true);
  });

  it("calcula planes activos y cumplimiento por línea desde planes e intervenciones", async () => {
    const { service, http } = createService({
      plans: [
        { id_plan: 1, id_line: 1, status: "approved" },
        { id_plan: 2, id_line: 1, status: "in_execution" },
        { id_plan: 3, id_line: 1, status: "completed" },
        { id_plan: 4, id_line: 1, status: "rejected" },
        { id_plan: 5, id_line: 2, status: "approved" },
      ],
      interventions: {
        "1": [{ result: "fulfilled" }, { result: "partial" }],
        "2": [{ result: "fulfilled" }],
        "3": [{ result: "unfulfilled" }],
      },
    });
    const lines = await service.getAllLines();
    const first = lines.find((line) => line.id === "1")!;
    expect(first.activePlans).toBe(2);
    expect(first.compliance).toBe(50);
    expect(http.get).not.toHaveBeenCalledWith(
      "/plans/4/interventions",
      expect.anything(),
    );
  });

  it("si /plans devuelve 403 usa /operators/me/plans como respaldo", async () => {
    const { service, http } = createService({
      plansError: new ApiError(403, "Sin permiso"),
      operatorsPlans: [
        {
          line: { id_line: 1 },
          plans: [
            { plan: { id_plan: 9, id_line: 1, status: "approved" } },
            { plan: { id_plan: 10, id_line: 1, status: "completed" } },
          ],
        },
      ],
      interventions: { "10": [{ result: "fulfilled" }] },
    });
    const line = await service.getLineById("1");
    expect(http.get).toHaveBeenCalledWith("/operators/me/plans", true);
    expect(line.activePlans).toBe(1);
    expect(line.compliance).toBe(100);
  });

  it("propaga errores de /plans distintos de 403 y tolera fallos de intervenciones", async () => {
    const failing = createService({
      plansError: new AppError("X", "caído"),
    });
    await expect(failing.service.getAllLines()).rejects.toThrow("caído");

    const tolerant = createService({
      plans: [
        { id_plan: 1, id_line: 1, status: "approved" },
        { id_plan: 3, id_line: 1, status: "completed" },
      ],
      interventionsError: true,
    });
    const line = await tolerant.service.getLineById("1");
    expect(line.activePlans).toBe(1);
    expect(line.compliance).toBe(0);
  });
});

describe("lineHooks", () => {
  it("useLines consulta el caso de uso y useCreateLine invalida líneas y dashboard", async () => {
    const listSpy = vi
      .spyOn(lineUseCases, "getLines")
      .mockResolvedValue([makeLine()]);
    const createSpy = vi
      .spyOn(lineUseCases, "createLine")
      .mockResolvedValue(makeLine({ id: "9" }));
    const list = renderHookWithQuery(() => useLines());
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    expect(list.result.current.data).toEqual([makeLine()]);
    expect(listSpy).toHaveBeenCalled();

    const mutation = renderHookWithQuery(() => useCreateLine(), {
      client: list.client,
    });
    const invalidate = vi.spyOn(list.client, "invalidateQueries");
    await mutation.result.current.mutateAsync({ name: "A", process: "B" });
    expect(createSpy).toHaveBeenCalledWith({ name: "A", process: "B" });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["lines"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["dashboard"] });
  });
});

describe("LineFormModal", () => {
  beforeEach(() => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([]);
  });

  it("no renderiza nada cuando open es false", () => {
    renderWithProviders(
      <LineFormModal open={false} line={null} onClose={() => {}} />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("valida campos obligatorios sin llamar al servicio", async () => {
    const createSpy = vi.spyOn(lineUseCases, "createLine");
    const user = userEvent.setup();
    renderWithProviders(
      <LineFormModal open line={null} onClose={() => {}} />,
    );
    await user.click(await screen.findByRole("button", { name: "Crear línea" }));
    expect(
      await screen.findByText("El nombre de la línea es obligatorio."),
    ).toBeInTheDocument();
    expect(screen.getByText("El proceso productivo es obligatorio.")).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("crea una línea, notifica éxito y cierra", async () => {
    const createSpy = vi
      .spyOn(lineUseCases, "createLine")
      .mockResolvedValue(makeLine({ id: "8", name: "Línea 8" }));
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<LineFormModal open line={null} onClose={onClose} />);
    await user.type(await screen.findByLabelText(/Nombre/), "  Línea 8 ");
    await user.type(screen.getByLabelText(/Proceso productivo/), " Mezcla ");
    await user.click(screen.getByRole("button", { name: "Crear línea" }));
    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        name: "Línea 8",
        process: "Mezcla",
      }),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      tone: "success",
      title: "Línea creada",
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("edita una línea existente y muestra errores del servidor conservando los datos", async () => {
    const updateSpy = vi
      .spyOn(lineUseCases, "updateLine")
      .mockRejectedValueOnce(new AppError("X", "Duplicada"));
    const onClose = vi.fn();
    const user = userEvent.setup();
    const line = makeLine({ id: "5", name: "Original", process: "Proceso" });
    renderWithProviders(
      <LineFormModal open line={line} onClose={onClose} />,
    );
    const nameInput = await screen.findByLabelText(/Nombre/);
    expect(nameInput).toHaveValue("Original");
    await user.clear(nameInput);
    await user.type(nameInput, "Editada");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Duplicada");
    expect(updateSpy).toHaveBeenCalledWith({
      id: "5",
      name: "Editada",
      process: "Proceso",
    });
    expect(onClose).not.toHaveBeenCalled();
    expect(nameInput).toHaveValue("Editada");
  });
});

describe("LineDetailModal", () => {
  it("no se abre sin lineId", () => {
    renderWithProviders(<LineDetailModal lineId={null} onClose={() => {}} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("carga y muestra el detalle de la línea con sus equipos", async () => {
    vi.spyOn(lineUseCases, "getLine").mockResolvedValue(
      makeLine({
        name: "Línea Detalle",
        process: "",
        equipment: [
          { id: "10", name: "Bomba", status: "operative" },
          { id: "11", name: "Motor", status: "stoped" },
        ],
        equipmentCount: 2,
        atRiskCount: 1,
        activePlans: 2,
        compliance: 77,
      }),
    );
    renderWithProviders(<LineDetailModal lineId="1" onClose={() => {}} />);
    expect(await screen.findByText("Línea Detalle")).toBeInTheDocument();
    expect(screen.getByText("Bomba")).toBeInTheDocument();
    expect(screen.getByText("Motor")).toBeInTheDocument();
    expect(screen.getByText("77%")).toBeInTheDocument();
    expect(screen.getByText("Sin proceso")).toBeInTheDocument();
  });

  it("muestra error y reintenta la consulta", async () => {
    const spy = vi
      .spyOn(lineUseCases, "getLine")
      .mockRejectedValueOnce(new AppError("X", "No"))
      .mockResolvedValueOnce(makeLine({ name: "Recuperada" }));
    const user = userEvent.setup();
    renderWithProviders(<LineDetailModal lineId="1" onClose={() => {}} />);
    expect(
      await screen.findByText("No fue posible obtener el detalle de la línea."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Recuperada")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe("LinesPage", () => {
  const lines = [
    makeLine({
      id: "1",
      name: "Envasado A",
      process: "Llenado",
      equipment: [{ id: "10", name: "Bomba", status: "operative" }],
      equipmentCount: 1,
      atRiskCount: 0,
      activePlans: 2,
      compliance: 90,
    }),
    makeLine({
      id: "2",
      name: "Mezcla B",
      process: "Mezclado",
      equipment: [{ id: "11", name: "Motor", status: "stoped" }],
      equipmentCount: 1,
      atRiskCount: 1,
      activePlans: 1,
      compliance: 40,
    }),
  ];

  it("muestra carga, luego tarjetas y permite filtrar por equipo o proceso", async () => {
    let resolve!: (value: Line[]) => void;
    vi.spyOn(lineUseCases, "getLines").mockImplementation(
      () => new Promise((res) => (resolve = res)),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<LinesPage />, { path: "/lines" });
    expect(await screen.findByText("Cargando líneas.")).toBeInTheDocument();
    resolve(lines);
    expect(await screen.findByText("Envasado A")).toBeInTheDocument();
    expect(screen.getByText("Mezcla B")).toBeInTheDocument();
    expect(screen.getByText("2 de 2 líneas")).toBeInTheDocument();

    await user.type(
      screen.getByRole("searchbox", { name: "Buscar líneas o equipos" }),
      "motor",
    );
    expect(screen.queryByText("Envasado A")).not.toBeInTheDocument();
    expect(screen.getByText("Mezcla B")).toBeInTheDocument();
    expect(screen.getByText("1 de 2 líneas")).toBeInTheDocument();

    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "inexistente");
    expect(screen.getByText("Sin líneas para esa búsqueda")).toBeInTheDocument();
  });

  it("muestra error de carga y permite reintentar", async () => {
    vi.spyOn(lineUseCases, "getLines")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(lines);
    const user = userEvent.setup();
    renderWithProviders(<LinesPage />, { path: "/lines" });
    expect(
      await screen.findByText("No fue posible cargar las líneas de producción."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Envasado A")).toBeInTheDocument();
  });

  it("oculta acciones de gestión sin permiso y restringe líneas no autorizadas", async () => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue(lines);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator", { lineIds: ["1"] }) }),
    });
    renderWithProviders(<LinesPage />, { path: "/lines" });
    expect(await screen.findByText("Envasado A")).toBeInTheDocument();
    expect(screen.queryByText("Mezcla B")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nueva línea" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar línea" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Eliminar línea" })).not.toBeInTheDocument();
  });

  it("permite crear, abrir detalle y eliminar con confirmación como administrador", async () => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue(lines);
    vi.spyOn(lineUseCases, "getLine").mockResolvedValue(lines[1]!);
    const deleteSpy = vi
      .spyOn(lineUseCases, "deleteLine")
      .mockResolvedValue(undefined);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<LinesPage />, { path: "/lines" });

    await user.click(await screen.findByRole("button", { name: "Nueva línea" }));
    expect(
      await screen.findByRole("dialog", { name: "Nueva línea de producción" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: "Ver detalle de Mezcla B" }));
    expect(
      await screen.findByRole("dialog", { name: "Mezcla B" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    const deleteButtons = screen.getAllByRole("button", { name: "Eliminar línea" });
    await user.click(deleteButtons[1]!);
    expect(
      await screen.findByRole("dialog", { name: "Eliminar línea de producción" }),
    ).toHaveTextContent('¿Eliminar la línea "Mezcla B"?');
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith("2"));
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      tone: "success",
      title: "Línea eliminada",
    });
  });

  it("muestra error de borrado dentro del diálogo de confirmación", async () => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue(lines);
    vi.spyOn(lineUseCases, "deleteLine").mockRejectedValue(
      new AppError("CONFLICT", "La línea tiene equipos asociados"),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<LinesPage />, { path: "/lines" });
    const deleteButtons = await screen.findAllByRole("button", {
      name: "Eliminar línea",
    });
    await user.click(deleteButtons[0]!);
    await user.click(await screen.findByRole("button", { name: "Eliminar" }));
    expect(
      await screen.findByText("La línea tiene equipos asociados"),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("abre el detalle con teclado y permite abrir la edición desde la tarjeta", async () => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue(lines);
    vi.spyOn(lineUseCases, "getLine").mockResolvedValue(lines[1]!);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<LinesPage />, { path: "/lines" });
    const card = await screen.findByRole("button", {
      name: "Ver detalle de Mezcla B",
    });
    card.focus();
    await user.keyboard("{Enter}");
    expect(
      await screen.findByRole("dialog", { name: "Mezcla B" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    const cardAgain = await screen.findByRole("button", {
      name: "Ver detalle de Mezcla B",
    });
    cardAgain.focus();
    await user.keyboard(" ");
    expect(
      await screen.findByRole("dialog", { name: "Mezcla B" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    await user.click(
      screen.getAllByRole("button", { name: "Editar línea" })[0]!,
    );
    expect(
      await screen.findByRole("dialog", {
        name: "Editar línea de producción",
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });
});

describe("esquemas exportados", () => {
  it("los esquemas son instancias de Zod reutilizables", () => {
    expect(createLineSchema).toBeInstanceOf(z.ZodObject);
    expect(updateLineSchema).toBeInstanceOf(z.ZodObject);
  });
});
