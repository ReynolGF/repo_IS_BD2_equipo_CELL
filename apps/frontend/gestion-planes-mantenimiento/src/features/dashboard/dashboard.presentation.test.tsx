import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderHook } from "@testing-library/react";
import { DashboardHero } from "./presentation/components/DashboardHero";
import { DashboardKpiGrid } from "./presentation/components/DashboardKpiGrid";
import { DashboardCharts } from "./presentation/components/DashboardCharts";
import { DashboardEquipmentAlertsPanel } from "./presentation/components/DashboardEquipmentAlertsPanel";
import { DashboardLinesPanel } from "./presentation/components/DashboardLinesPanel";
import { DashboardPriorityPlansPanel } from "./presentation/components/DashboardPriorityPlansPanel";
import { DashboardRecentInterventionsPanel } from "./presentation/components/DashboardRecentInterventionsPanel";
import { DashboardBottomStrip } from "./presentation/components/DashboardBottomStrip";
import { DashboardPage } from "./presentation/pages/DashboardPage";
import { useDashboardGreeting } from "./presentation/hooks/useDashboardGreeting";
import { useDashboardSummary } from "./presentation/hooks/useDashboardSummary";
import { dashboardUseCases } from "./composition";
import { lineUseCases } from "#/features/lines/composition";
import { systemUseCases } from "#/features/systems/composition";
import { renderHookWithQuery, renderWithProviders } from "#/test/render";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { makeLine, makeSession, makeSystem, userForRole } from "#/test/factories";
import type { DashboardSummary } from "./domain/models/DashboardSummary";

afterEach(() => {
  vi.useRealTimers();
});

function makeSummary(
  overrides: Partial<DashboardSummary> = {},
): DashboardSummary {
  return {
    activePlans: 3,
    pendingReview: 2,
    inExecution: 1,
    compliance: 85,
    equipmentAtRisk: 1,
    openReinspections: 2,
    totalTasks: 12,
    totalEquipment: 5,
    activity: [
      { label: "lun", value: 1 },
      { label: "mar", value: 3 },
    ],
    pipeline: [
      { label: "Borrador", value: 1, color: "#111" },
      { label: "Aprobado", value: 2, color: "#222" },
    ],
    priorityPlans: [
      {
        id: "7",
        code: "PM-2026-007",
        lineName: "Línea 1",
        statusLabel: "Pendiente de revisión",
        statusTone: "warning",
        progress: 50,
        tasksCount: 5,
        createdByName: "Laura",
      },
    ],
    equipmentAlerts: [
      {
        id: "11",
        name: "Equipo 11",
        code: null,
        lineName: "Línea 1",
        status: "in-risk",
        updatedAt: new Date().toISOString(),
      },
    ],
    recentInterventions: [
      {
        id: "1",
        operatorName: "Carlos",
        planCode: "PM-2026-007",
        taskTitle: "Revisar rodamientos",
        result: "conforme",
        createdAt: new Date().toISOString(),
      },
    ],
    lines: [
      {
        id: "1",
        name: "Línea 1",
        equipmentCount: 2,
        atRisk: 1,
        activePlans: 1,
        compliance: 85,
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  useSessionStore.setState({ session: null });
});

describe("useDashboardGreeting", () => {
  it("saluda según la hora local en los límites de cada franja", () => {
    const cases: Array<[number, string]> = [
      [0, "Buenos días"],
      [11, "Buenos días"],
      [12, "Buenas tardes"],
      [18, "Buenas tardes"],
      [19, "Buenas noches"],
      [23, "Buenas noches"],
    ];
    for (const [hour, expected] of cases) {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 5, 15, hour, 30));
      const { result, unmount } = renderHook(() => useDashboardGreeting());
      expect(result.current.greeting).toBe(expected);
      expect(result.current.todayLabel).toBe("15 de jun de 2026");
      unmount();
      vi.useRealTimers();
    }
  });
});

describe("useDashboardSummary", () => {
  it("se deshabilita sin sesión y consulta con el alcance del usuario", async () => {
    const spy = vi
      .spyOn(dashboardUseCases, "getSummary")
      .mockResolvedValue(makeSummary());
    const disabled = renderHookWithQuery(() => useDashboardSummary());
    expect(disabled.result.current.fetchStatus).toBe("idle");
    expect(spy).not.toHaveBeenCalled();

    useSessionStore.setState({
      session: makeSession({
        user: userForRole("operator", { lineIds: ["1"], operatorId: "20" }),
      }),
    });
    const enabled = renderHookWithQuery(() => useDashboardSummary());
    await waitFor(() => expect(enabled.result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith({
      role: "operator",
      lineIds: ["1"],
      operatorId: "20",
    });
  });

  it("omite operatorId cuando el usuario no lo tiene", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const spy = vi
      .spyOn(dashboardUseCases, "getSummary")
      .mockResolvedValue(makeSummary());
    const { result } = renderHookWithQuery(() => useDashboardSummary());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith({ role: "admin", lineIds: ["1", "2"] });
  });
});

describe("DashboardHero", () => {
  const summary = makeSummary();

  it("como admin muestra revisar planes, sensores y métricas", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    renderWithProviders(
      <DashboardHero
        summary={summary}
        firstName="Ana"
        greeting="Buenos días"
        todayLabel="15 jun"
      />,
      { path: "/" },
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Buenos días, Ana/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Revisar planes/ })).toHaveAttribute(
      "href",
      expect.stringContaining("/plans"),
    );
    expect(screen.getByRole("link", { name: /Ver sensores/ })).toHaveAttribute(
      "href",
      expect.stringContaining("/sensors"),
    );
    expect(screen.getByText("15 jun")).toBeInTheDocument();
    expect(screen.getByText("1 líneas visibles")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Cumplimiento 85%" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Cumplimiento")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("como técnico muestra generar plan y sensores", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    renderWithProviders(
      <DashboardHero
        summary={summary}
        firstName="Tec"
        greeting="Buenas tardes"
        todayLabel="15 jun"
      />,
      { path: "/" },
    );
    expect(
      await screen.findByRole("link", { name: /Generar un plan/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver sensores/ })).toBeInTheDocument();
  });

  it("como operario dirige a mis tareas y oculta sensores", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    renderWithProviders(
      <DashboardHero
        summary={summary}
        firstName="Op"
        greeting="Buenas noches"
        todayLabel="15 jun"
      />,
      { path: "/" },
    );
    expect(
      await screen.findByRole("link", { name: /Ir a mis tareas/ }),
    ).toHaveAttribute("href", expect.stringContaining("/execution"));
    expect(screen.queryByRole("link", { name: /Ver sensores/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /planes/ })).not.toBeInTheDocument();
  });
});

describe("DashboardKpiGrid", () => {
  it("muestra estados estables y sin alertas", () => {
    render(<DashboardKpiGrid summary={makeSummary({ equipmentAtRisk: 0, openReinspections: 0, compliance: 85 })} />);
    expect(screen.getByText("Estable")).toBeInTheDocument();
    expect(screen.getByText("Sin alertas")).toBeInTheDocument();
    expect(screen.getByText("Al día")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("85%")).toBeInTheDocument();
    expect(screen.getByText(/1 en ejecución · 2 por revisar/)).toBeInTheDocument();
  });

  it("muestra estados de atención cuando hay problemas", () => {
    render(
      <DashboardKpiGrid
        summary={makeSummary({ compliance: 50, equipmentAtRisk: 2, openReinspections: 1 })}
      />,
    );
    expect(screen.getByText("Atención")).toBeInTheDocument();
    expect(screen.getByText("Revisar")).toBeInTheDocument();
    expect(screen.getByText("Abiertas")).toBeInTheDocument();
  });
});

describe("DashboardCharts", () => {
  it("muestra total de registros, gráfico de actividad y distribución del ciclo", () => {
    render(
      <DashboardCharts
        activity={[
          { label: "lun", value: 1 },
          { label: "mar", value: 2 },
        ]}
        pipeline={[
          { label: "Borrador", value: 1, color: "#111" },
          { label: "Aprobado", value: 2, color: "#222" },
        ]}
      />,
    );
    expect(screen.getByText(/3 registros/)).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "Intervenciones registradas en los últimos siete días",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /Distribución de planes por estado\. Total: 3/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ciclo de planes")).toBeInTheDocument();
  });
});

describe("DashboardEquipmentAlertsPanel", () => {
  it("lista alertas, abre detalle con clic y teclado y muestra estado vacío", async () => {
    const onSelectEquipment = vi.fn();
    const user = userEvent.setup();
    const alerts = makeSummary().equipmentAlerts;
    const { unmount } = renderWithProviders(
      <DashboardEquipmentAlertsPanel
        alerts={alerts}
        onSelectEquipment={onSelectEquipment}
      />,
      { path: "/" },
    );
    const row = await screen.findByRole("button", {
      name: "Ver detalle de Equipo 11",
    });
    expect(screen.getByText("En riesgo")).toBeInTheDocument();
    await user.click(row);
    expect(onSelectEquipment).toHaveBeenCalledWith("11");
    row.focus();
    await user.keyboard("{Enter}");
    expect(onSelectEquipment).toHaveBeenCalledTimes(2);
    await user.keyboard(" ");
    expect(onSelectEquipment).toHaveBeenCalledTimes(3);
    unmount();

    renderWithProviders(
      <DashboardEquipmentAlertsPanel alerts={[]} onSelectEquipment={() => {}} />,
      { path: "/" },
    );
    expect(
      await screen.findByText("Todos los equipos están operativos."),
    ).toBeInTheDocument();
  });
});

describe("DashboardLinesPanel", () => {
  it("muestra líneas con progreso y abre detalle al hacer clic", async () => {
    const onSelectLine = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <DashboardLinesPanel lines={makeSummary().lines} onSelectLine={onSelectLine} />,
      { path: "/" },
    );
    const card = await screen.findByRole("button", {
      name: "Ver detalle de Línea 1",
    });
    expect(screen.getByText("1 alertas")).toBeInTheDocument();
    expect(screen.getByText(/2 equipos · 1 planes/)).toBeInTheDocument();
    await user.click(card);
    expect(onSelectLine).toHaveBeenCalledWith("1");
    card.focus();
    await user.keyboard("{Enter}");
    expect(onSelectLine).toHaveBeenCalledTimes(2);
  });

  it("muestra Estable sin alertas", async () => {
    renderWithProviders(
      <DashboardLinesPanel
        lines={[{ ...makeSummary().lines[0]!, atRisk: 0 }]}
        onSelectLine={() => {}}
      />,
      { path: "/" },
    );
    expect(await screen.findByText("Estable")).toBeInTheDocument();
  });
});

describe("DashboardPriorityPlansPanel", () => {
  it("como admin enlaza cada plan a su detalle y muestra metadatos", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    renderWithProviders(
      <DashboardPriorityPlansPanel plans={makeSummary().priorityPlans} />,
      { path: "/" },
    );
    const link = await screen.findByRole("link", { name: /PM-2026-007/ });
    expect(link).toHaveAttribute("href", "/plans/7");
    expect(screen.getByText("Línea 1")).toBeInTheDocument();
    expect(screen.getByText(/5 tareas · Laura/)).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("Pendiente de revisión")).toBeInTheDocument();
  });

  it("sin permiso de planes enlaza a ejecución y muestra vacío", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const { unmount } = renderWithProviders(
      <DashboardPriorityPlansPanel plans={makeSummary().priorityPlans} />,
      { path: "/" },
    );
    const link = await screen.findByRole("link", { name: /PM-2026-007/ });
    expect(link).toHaveAttribute("href", expect.stringContaining("/execution"));
    expect(link.getAttribute("href")).toContain("plan=");
    unmount();

    renderWithProviders(<DashboardPriorityPlansPanel plans={[]} />, {
      path: "/",
    });
    expect(
      await screen.findByText("No hay planes pendientes de atención."),
    ).toBeInTheDocument();
  });
});

describe("DashboardRecentInterventionsPanel", () => {
  it("muestra intervenciones recientes y estado vacío", async () => {
    const { unmount } = renderWithProviders(
      <DashboardRecentInterventionsPanel
        interventions={makeSummary().recentInterventions}
      />,
      { path: "/" },
    );
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.getByText(/Carlos · PM-2026-007/)).toBeInTheDocument();
    expect(screen.getByText("Conforme")).toBeInTheDocument();
    unmount();

    renderWithProviders(<DashboardRecentInterventionsPanel interventions={[]} />, {
      path: "/",
    });
    expect(
      await screen.findByText("Aún no hay intervenciones recientes."),
    ).toBeInTheDocument();
  });
});

describe("DashboardBottomStrip", () => {
  it("muestra tareas, equipos, revisión y enlace a reportes según permiso", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const { unmount } = renderWithProviders(
      <DashboardBottomStrip summary={makeSummary()} />,
      { path: "/" },
    );
    expect(await screen.findByText("12 tareas disponibles")).toBeInTheDocument();
    expect(screen.getByText("5 elementos monitoreados")).toBeInTheDocument();
    expect(screen.getByText("2 planes esperan revisión")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Abrir reportes/ })).toHaveAttribute(
      "href",
      "/reports",
    );
    unmount();

    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    renderWithProviders(
      <DashboardBottomStrip summary={makeSummary({ totalTasks: null })} />,
      { path: "/" },
    );
    expect(await screen.findByText("5 elementos monitoreados")).toBeInTheDocument();
    expect(screen.queryByText(/tareas disponibles/)).not.toBeInTheDocument();
    // El jefe también tiene reports.view: el enlace a reportes está disponible.
    expect(
      screen.getByRole("link", { name: /Abrir reportes/ }),
    ).toHaveAttribute("href", "/reports");
  });
});

describe("DashboardPage", () => {
  it("muestra carga y luego el panel completo con modales de equipo y línea", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin", { name: "Ana Pérez" }) }),
    });
    let resolveSummary!: (value: DashboardSummary) => void;
    const spy = vi.spyOn(dashboardUseCases, "getSummary").mockImplementation(
      () => new Promise((res) => (resolveSummary = res)),
    );
    vi.spyOn(systemUseCases, "getSystem").mockResolvedValue(
      makeSystem({ id: "11", name: "Equipo 11" }),
    );
    vi.spyOn(lineUseCases, "getLine").mockResolvedValue(
      makeLine({ id: "1", name: "Línea 1" }),
    );
    const user = userEvent.setup();
    renderWithProviders(<DashboardPage />, { path: "/" });
    expect(
      await screen.findByText("Preparando el panel de operación."),
    ).toBeInTheDocument();
    resolveSummary(makeSummary());
    expect(await screen.findByText("Actividad reciente")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /Ana/,
    );
    expect(screen.getByText("Planes que requieren atención")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith({
      role: "admin",
      lineIds: ["1", "2"],
    });

    await user.click(screen.getByRole("button", { name: "Ver detalle de Equipo 11" }));
    expect(
      await screen.findByRole("dialog", { name: "Equipo 11" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    await user.click(screen.getByRole("button", { name: "Ver detalle de Línea 1" }));
    expect(
      await screen.findByRole("dialog", { name: "Línea 1" }),
    ).toBeInTheDocument();
  });

  it("muestra error y permite reintentar la carga", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator", { name: "Carlos Operario" }) }),
    });
    vi.spyOn(dashboardUseCases, "getSummary")
      .mockRejectedValueOnce(new Error("Fallo de red"))
      .mockResolvedValueOnce(makeSummary());
    const user = userEvent.setup();
    renderWithProviders(<DashboardPage />, { path: "/" });
    expect(
      await screen.findByText(
        "No fue posible cargar el panel. Revisa la sesión e intenta nuevamente.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Actividad reciente")).toBeInTheDocument();
    expect(dashboardUseCases.getSummary).toHaveBeenCalledTimes(2);
  });

  it("sin usuario se queda en carga y no dispara la consulta", async () => {
    const spy = vi.spyOn(dashboardUseCases, "getSummary");
    renderWithProviders(<DashboardPage />, { path: "/" });
    expect(
      await screen.findByText("Preparando el panel de operación."),
    ).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });
});
