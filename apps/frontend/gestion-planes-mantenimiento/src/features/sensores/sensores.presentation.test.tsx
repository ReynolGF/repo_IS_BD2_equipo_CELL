import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SensorFilters } from "./presentation/components/SensorFilters";
import { SensorKpis } from "./presentation/components/SensorKpis";
import { LiveMonitoringPanel } from "./presentation/components/LiveMonitoringPanel";
import { SensorHistoryCharts } from "./presentation/components/SensorHistoryCharts";
import { SensorHistoryTable } from "./presentation/components/SensorHistoryTable";
import { ReadingStatsPanel } from "./presentation/components/ReadingStatsPanel";
import { RejectedReadingsPanel } from "./presentation/components/RejectedReadingsPanel";
import { RawReadingsPanel } from "./presentation/components/RawReadingsPanel";
import { ReadingsFilters } from "./presentation/components/ReadingsFilters";
import { ReadingsProvider } from "./presentation/state/ReadingsProvider";
import {
  useReadingsDispatch,
  useReadingsState,
} from "./presentation/state/readingsContext";
import { SensorsPage } from "./presentation/pages/SensorsPage";
import { SensorsReadingsPage } from "./presentation/pages/SensorsReadingsPage";
import { useSensorAutoSimulation } from "./presentation/hooks/useSensorAutoSimulation";
import { useLiveSensors } from "./presentation/hooks/useLiveSensors";
import { useSensorSeries } from "./presentation/hooks/useSensorSeries";
import {
  useLineReadingStats,
  useSystemReadingStats,
} from "./presentation/hooks/useReadingStats";
import { useRejectedReadings } from "./presentation/hooks/useRejectedReadings";
import { useSystemReadings } from "./presentation/hooks/useSystemReadings";
import {
  useLineSystemStatus,
  useSystemStatus,
  useUpdateSystemStatus,
} from "./presentation/hooks/useSystemStatus";
import { useIngestReadings } from "./presentation/hooks/useIngestReadings";
import { useLiveSensorHistory } from "./presentation/hooks/useLiveSensorHistory";
import { liveHistoryStore } from "./presentation/state/liveHistoryStore";
import {
  GRANULARITY_LABELS,
  STATUS_TONES,
} from "./presentation/utils/readingLabels";
import { sensorUseCases, sensorReadingUseCases } from "./composition";
import { lineUseCases } from "#/features/lines/composition";
import { systemUseCases } from "#/features/systems/composition";
import { renderHookWithQuery, renderWithProviders } from "#/test/render";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import { AppError } from "#/shared/errors/AppError";
import {
  makeLine,
  makeLiveSnapshot,
  makeReadingsPage,
  makeRejectedPage,
  makeSensorSeries,
  makeSession,
  makeStatsRow,
  makeStatus,
  makeSystem,
  userForRole,
} from "#/test/factories";

vi.mock("./presentation/hooks/useSensorAutoSimulation", () => ({
  useSensorAutoSimulation: vi.fn(),
}));

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
  vi.mocked(useSensorAutoSimulation).mockClear();
});

const search = {
  system: "",
  line: "",
  range: "24h" as const,
  metric: "vibration" as const,
};

const liveSystem = makeLiveSnapshot().systems[0]!;

describe("etiquetas de lecturas", () => {
  it("define tonos por estado y etiquetas de agrupación", () => {
    expect(STATUS_TONES).toEqual({
      operational: "success",
      under_maintenance: "warning",
      faulty: "danger",
      stopped: "neutral",
    });
    expect(GRANULARITY_LABELS).toEqual({
      none: "Sin agrupar",
      hour: "Por hora",
      day: "Por día",
    });
  });
});

describe("SensorFilters", () => {
  it("notifica cambios de línea, sistema, ventana y métrica", async () => {
    const onSearchChange = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <SensorFilters
        search={search}
        lineOptions={[
          ["1", "Línea 1"],
          ["2", "Línea 2"],
        ]}
        systemOptions={[{ id: "10", name: "Bomba" }]}
        onSearchChange={onSearchChange}
      />,
      { path: "/sensors" },
    );
    await screen.findByLabelText("Filtrar por línea");
    await user.selectOptions(screen.getByLabelText("Filtrar por línea"), "2");
    expect(onSearchChange).toHaveBeenLastCalledWith({ line: "2", system: "" });
    await user.selectOptions(
      screen.getByLabelText("Filtrar histórico por sistema"),
      "10",
    );
    expect(onSearchChange).toHaveBeenLastCalledWith({ system: "10" });
    await user.selectOptions(screen.getByLabelText("Ventana histórica"), "7d");
    expect(onSearchChange).toHaveBeenLastCalledWith({ range: "7d" });
    const pressure = screen.getByRole("button", { name: "Presión" });
    expect(screen.getByRole("button", { name: "Vibración" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(pressure);
    expect(onSearchChange).toHaveBeenLastCalledWith({ metric: "pressure" });
  });
});

describe("SensorKpis", () => {
  it("muestra valores, unidades, estados y conteo de alertas", async () => {
    renderWithProviders(
      <SensorKpis
        focusedSystemName="Bomba"
        focusedLiveSystem={liveSystem}
        liveRowsCount={3}
        liveAlerts={1}
        liveIsError={false}
        updatedLabel="En vivo · ahora"
      />,
      { path: "/sensors" },
    );
    expect(await screen.findByText(/Temperatura · Bomba/)).toBeInTheDocument();
    expect(screen.getAllByText(/60/).length).toBeGreaterThan(0);
    expect(screen.getByText("°C")).toBeInTheDocument();
    expect(screen.getByText("Cerca del umbral")).toBeInTheDocument();
    expect(screen.getByText("Sistemas con alerta")).toBeInTheDocument();
    expect(screen.getByText(/de 3/)).toBeInTheDocument();
    expect(screen.getByText("En vivo · ahora")).toBeInTheDocument();
  });

  it("muestra guiones y mensaje de reconexión sin datos o con error", async () => {
    renderWithProviders(
      <SensorKpis
        focusedSystemName={undefined}
        focusedLiveSystem={undefined}
        liveRowsCount={0}
        liveAlerts={0}
        liveIsError
        updatedLabel="En vivo"
      />,
      { path: "/sensors" },
    );
    expect(await screen.findByText("Reconectando…")).toBeInTheDocument();
    expect(screen.getAllByText(/—/).length).toBeGreaterThanOrEqual(3);
    expect(screen.queryByText(/· Bomba/)).not.toBeInTheDocument();
  });
});

describe("LiveMonitoringPanel", () => {
  const baseProps = {
    systemOptions: [
      { id: "10", name: "Bomba" },
      { id: "11", name: "Motor" },
    ],
    selectedSystemId: "10",
    onSelectSystem: vi.fn(),
    focusedLiveSystem: liveSystem,
    liveScopeLabel: "Bomba · Línea 1",
    updatedLabel: "En vivo",
    isPending: false,
    isError: false,
    isSuccess: true,
    onRetry: vi.fn(),
    liveHistory: [],
  };

  it("muestra tarjetas en vivo con valores y gráficos", async () => {
    const user = userEvent.setup();
    const onSelectSystem = vi.fn();
    renderWithProviders(
      <LiveMonitoringPanel
        {...baseProps}
        onSelectSystem={onSelectSystem}
        liveHistory={[
          {
            timestamp: new Date(2026, 5, 15, 10, 0, 5),
            filterKey: "10",
            values: { temperature: 61, vibration: 5, pressure: 600 },
          },
        ]}
      />,
      { path: "/sensors" },
    );
    expect(await screen.findByText("Monitoreo en vivo")).toBeInTheDocument();
    expect(screen.getAllByText("60").length).toBeGreaterThan(0);
    expect(screen.getAllByText("°C").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Cerca del umbral").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("img", {
        name: /Serie en vivo de vibración de Bomba/,
      }),
    ).toBeInTheDocument();
    await user.selectOptions(
      screen.getByLabelText("Sistema para monitoreo en vivo"),
      "11",
    );
    expect(onSelectSystem).toHaveBeenCalledWith("11");
  });

  it("muestra carga, error con reintento y estado exitoso sin lectura", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(
      <LiveMonitoringPanel {...baseProps} isPending isSuccess={false} />,
      { path: "/sensors" },
    );
    expect(
      await screen.findByText("Conectando con los sensores en vivo…"),
    ).toBeInTheDocument();
    unmount();

    const errorView = renderWithProviders(
      <LiveMonitoringPanel
        {...baseProps}
        isError
        isSuccess={false}
        onRetry={onRetry}
      />,
      { path: "/sensors" },
    );
    expect(
      await screen.findByText(/No fue posible obtener las lecturas en vivo/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalled();
    errorView.unmount();

    renderWithProviders(
      <LiveMonitoringPanel
        {...baseProps}
        focusedLiveSystem={undefined}
        liveHistory={[]}
      />,
      { path: "/sensors" },
    );
    expect(await screen.findAllByText("—")).toHaveLength(3);
  });
});

describe("SensorHistoryCharts", () => {
  const statusSystem = {
    id: "10",
    name: "Bomba",
    lineName: "Línea 1",
    status: "in-risk" as const,
    statusUpdatedAt: new Date(2026, 5, 15, 10),
  };

  it("muestra título, unidad, gráfico y estado de sistemas con tendencia", async () => {
    renderWithProviders(
      <SensorHistoryCharts
        metric="vibration"
        range="24h"
        chartTitle="Línea 1"
        unit="mm/s"
        chartData={[{ label: "10:00", value: 3 }]}
        metricSeries={[makeSensorSeries()]}
        systemStatus={[statusSystem]}
        isFetching={false}
      />,
      { path: "/sensors" },
    );
    expect(await screen.findByText("Vibración · Línea 1")).toBeInTheDocument();
    expect(screen.getByText(/promedio agregado. Unidad: mm\/s/)).toBeInTheDocument();
    expect(screen.getByText("En riesgo")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "Serie histórica de vibración de Línea 1",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Tendencia reciente de Bomba" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver sistemas/ })).toHaveAttribute(
      "href",
      "/systems",
    );
  });

  it("muestra indicador de actualización, límite de 6 sistemas y estado vacío", async () => {
    const many = Array.from({ length: 8 }, (_, index) => ({
      ...statusSystem,
      id: String(index),
      name: `Sistema ${index}`,
    }));
    const { unmount } = renderWithProviders(
      <SensorHistoryCharts
        metric="pressure"
        range="7d"
        chartTitle="Todas"
        unit="kPa"
        chartData={[]}
        metricSeries={[]}
        systemStatus={many}
        isFetching
      />,
      { path: "/sensors" },
    );
    expect(await screen.findByLabelText("Actualizando histórico")).toBeInTheDocument();
    expect(screen.getAllByText(/^Sistema \d$/)).toHaveLength(6);
    expect(screen.getByText("Sin datos para el período seleccionado.")).toBeInTheDocument();
    unmount();

    renderWithProviders(
      <SensorHistoryCharts
        metric="temperature"
        range="1h"
        chartTitle="Nada"
        unit="°C"
        chartData={[]}
        metricSeries={[]}
        systemStatus={[]}
        isFetching={false}
      />,
      { path: "/sensors" },
    );
    expect(
      await screen.findByText("No hay sistemas para los filtros."),
    ).toBeInTheDocument();
  });
});

describe("SensorHistoryTable", () => {
  const series = [
    makeSensorSeries({
      id: "10:vibration",
      systemId: "10",
      systemName: "Bomba",
      lineName: "Línea 1",
      points: [
        { timestamp: new Date(2026, 5, 15, 10), value: 2 },
        { timestamp: new Date(2026, 5, 15, 11), value: 6 },
      ],
      threshold: 4.5,
      unit: "mm/s",
    }),
    makeSensorSeries({
      id: "11:vibration",
      systemId: "11",
      systemName: "Motor",
      lineName: "Línea 2",
      points: [],
      threshold: 4.5,
      unit: "mm/s",
    }),
  ];

  it("resume última lectura, promedio, máximo, umbral y estado", async () => {
    const onSelectSystem = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <SensorHistoryTable
        series={series}
        metric="vibration"
        unit="mm/s"
        onSelectSystem={onSelectSystem}
      />,
      { path: "/sensors" },
    );
    expect(await screen.findByText("Bomba")).toBeInTheDocument();
    expect(screen.getByText("Motor")).toBeInTheDocument();
    expect(screen.getByText("Sobre umbral")).toBeInTheDocument();
    expect(screen.getByText("Normal")).toBeInTheDocument();
    expect(screen.getByText("6 mm/s")).toBeInTheDocument();
    await user.click(screen.getByText("Bomba"));
    expect(onSelectSystem).toHaveBeenCalledWith("10");
  });

  it("muestra mensaje vacío sin series", async () => {
    renderWithProviders(
      <SensorHistoryTable
        series={[]}
        metric="temperature"
        unit="°C"
        onSelectSystem={() => {}}
      />,
      { path: "/sensors" },
    );
    expect(
      await screen.findByText("No hay lecturas para la ventana seleccionada."),
    ).toBeInTheDocument();
  });

  it("ordena por sistema, última lectura, promedio, máximo, umbral y estado", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <SensorHistoryTable
        series={series}
        metric="vibration"
        unit="mm/s"
        onSelectSystem={() => {}}
      />,
      { path: "/sensors" },
    );
    await screen.findByText("Bomba");
    for (const header of [
      "Sistema",
      "Última lectura (mm/s)",
      "Promedio (mm/s)",
      "Máximo (mm/s)",
      "Umbral (mm/s)",
      "Estado",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });
});

describe("ReadingStatsPanel", () => {
  const baseProps = {
    title: "Estadísticas de prueba",
    scopeName: "Línea 1",
    caption: "Estadísticas de prueba",
    emptyMessage: "Sin estadísticas para el filtro.",
    errorMessage: "No fue posible calcular las estadísticas de prueba.",
    onRetry: () => {},
    systemName: (id: string) => (id === "10" ? "Bomba" : "Motor"),
  };

  it("muestra carga, error con reintento, filas con período nulo y ordena todas las columnas", async () => {
    const onRetry = vi.fn();
    const rows = [
      makeStatsRow({
        idSystem: "10",
        sensorType: "temperature",
        periodStart: new Date(2026, 5, 1, 10),
        count: 10,
        min: 50,
        max: 70,
        avg: 60,
      }),
      makeStatsRow({
        idSystem: "11",
        sensorType: "vibration",
        periodStart: null,
        count: 5,
        min: 1.5,
        max: 9,
        avg: 4.5,
      }),
    ];
    const renderPanel = (props: {
      rows: typeof rows | undefined;
      isPending?: boolean;
      isError?: boolean;
    }) => (
      <ReadingsProvider>
        <ReadingStatsPanel
          {...baseProps}
          onRetry={onRetry}
          rows={props.rows}
          isPending={props.isPending ?? false}
          isError={props.isError ?? false}
        />
      </ReadingsProvider>
    );
    const user = userEvent.setup();
    const view = renderWithProviders(
      renderPanel({ rows: undefined, isPending: true }),
      { path: "/sensors/readings" },
    );
    expect(
      await screen.findByText("Calculando estadísticas…"),
    ).toBeInTheDocument();

    view.rerender(renderPanel({ rows: undefined, isError: true }));
    expect(
      await screen.findByText("No fue posible calcular las estadísticas de prueba."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledOnce();

    view.rerender(renderPanel({ rows }));
    expect(await screen.findByText("Bomba")).toBeInTheDocument();
    expect(screen.getByText("Motor")).toBeInTheDocument();
    expect(screen.getByText("Todo el período")).toBeInTheDocument();
    expect(screen.getByText("Temperatura")).toBeInTheDocument();
    expect(screen.getByText("Vibración")).toBeInTheDocument();
    expect(screen.getByText("2 grupos")).toBeInTheDocument();

    for (const header of [
      "Sistema",
      "Sensor",
      "Período",
      "Lecturas",
      "Mín.",
      "Máx.",
      "Promedio",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }

    view.rerender(renderPanel({ rows: [] }));
    expect(
      await screen.findByText("Sin estadísticas para el filtro."),
    ).toBeInTheDocument();
  });
});

describe("RejectedReadingsPanel", () => {
  const rejectedRows = [
    makeRejectedPage({
      total: 2,
      items: [
        {
          idSystem: "10",
          receivedAt: new Date(2026, 5, 1, 10),
          reason: "Fuera de rango",
          raw: '{"value":9999}',
        },
        {
          idSystem: "10",
          receivedAt: new Date(2026, 5, 1, 11),
          reason: "Formato inválido",
          raw: '{"value":"abc"}',
        },
      ],
    }),
  ][0]!;

  it("muestra carga, error con reintento, filas ordenables y estado vacío", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    const view = renderWithProviders(
      <RejectedReadingsPanel
        data={undefined}
        isPending
        isError={false}
        onRetry={onRetry}
      />,
      { path: "/sensors/readings" },
    );
    expect(
      await screen.findByText("Cargando lecturas rechazadas…"),
    ).toBeInTheDocument();

    view.rerender(
      <RejectedReadingsPanel
        data={undefined}
        isPending={false}
        isError
        onRetry={onRetry}
      />,
    );
    expect(
      await screen.findByText("No fue posible cargar las lecturas rechazadas."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledOnce();

    view.rerender(
      <RejectedReadingsPanel
        data={rejectedRows}
        isPending={false}
        isError={false}
        onRetry={onRetry}
      />,
    );
    expect(await screen.findByText("2 rechazadas")).toBeInTheDocument();
    expect(screen.getByText("Fuera de rango")).toBeInTheDocument();
    expect(screen.getByText("Formato inválido")).toBeInTheDocument();
    expect(screen.getByText('{"value":9999}')).toBeInTheDocument();
    const sortHeader = "Recibida";
    await user.click(
      screen.getByRole("button", { name: `Ordenar por ${sortHeader}` }),
    );
    expect(
      screen.getByRole("columnheader", { name: sortHeader }),
    ).toHaveAttribute("aria-sort", "ascending");

    view.rerender(
      <RejectedReadingsPanel
        data={{ ...rejectedRows, items: [], total: 0 }}
        isPending={false}
        isError={false}
        onRetry={onRetry}
      />,
    );
    expect(
      await screen.findByText("Sin lecturas rechazadas"),
    ).toBeInTheDocument();
  });
});

describe("RawReadingsPanel", () => {
  it("ordena lecturas por fecha, sensor y valor", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ReadingsProvider>
        <RawReadingsPanel
          selectedSystemName="Bomba"
          isPending={false}
          isError={false}
          onRetry={() => {}}
          page={makeReadingsPage({ total: 120 })}
        />
      </ReadingsProvider>,
      { path: "/sensors/readings" },
    );
    expect(await screen.findByText("120 lecturas")).toBeInTheDocument();
    for (const header of ["Medida", "Sensor", "Valor"]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });
});

describe("ReadingsFilters y contexto de lecturas", () => {
  it("actualiza línea, sistema y resume el sistema seleccionado", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ReadingsProvider>
        <ReadingsFilters
          lines={[
            { id: "1", name: "Línea 1" },
            { id: "2", name: "Línea 2" },
          ]}
          lineSystems={[
            { id: "10", name: "Bomba" },
            { id: "11", name: "Motor" },
          ]}
          selectedSystem={{ name: "Motor", lineName: "Línea 1" }}
          canRead
        />
      </ReadingsProvider>,
      { path: "/sensors/readings" },
    );
    expect(
      await screen.findByLabelText("Seleccionar línea"),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Seleccionar línea"), "1");
    expect(screen.getByLabelText("Seleccionar línea")).toHaveValue("1");
    await user.selectOptions(screen.getByLabelText("Seleccionar sistema"), "11");
    expect(screen.getByLabelText("Seleccionar sistema")).toHaveValue("11");
    expect(screen.getByText("Motor · Línea 1")).toBeInTheDocument();
    const live = screen.getByRole("checkbox", { name: "Tiempo real (1 s)" });
    expect(live).toBeChecked();
    await user.click(live);
    expect(live).not.toBeChecked();
  });

  it("falla explícitamente fuera de ReadingsProvider", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useReadingsState())).toThrow(
      "useReadingsState debe usarse dentro de ReadingsProvider.",
    );
    expect(() => renderHook(() => useReadingsDispatch())).toThrow(
      "useReadingsDispatch debe usarse dentro de ReadingsProvider.",
    );
    errorSpy.mockRestore();
  });
});

describe("hooks de sensores", () => {
  beforeEach(() => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
  });

  it("useSensorSeries consulta con alcance y filtros; se deshabilita sin sesión", async () => {
    const spy = vi.spyOn(sensorUseCases, "getSensorSeries").mockResolvedValue([]);
    useSessionStore.setState({ session: null });
    const disabled = renderHookWithQuery(() =>
      useSensorSeries({ range: "24h", metric: "vibration" }),
    );
    expect(disabled.result.current.fetchStatus).toBe("idle");
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const enabled = renderHookWithQuery(() =>
      useSensorSeries({
        range: "24h",
        metric: "pressure",
        systemId: "10",
        lineId: "1",
      }),
    );
    await waitFor(() => expect(enabled.result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith(
      { range: "24h", metric: "pressure", systemId: "10", lineId: "1" },
      { allLines: true, lineIds: ["1", "2"] },
    );
  });

  it("useLiveSensors consulta, registra historial y se deshabilita sin sesión", async () => {
    const spy = vi
      .spyOn(sensorUseCases, "getLiveSensors")
      .mockResolvedValue(makeLiveSnapshot());
    useSessionStore.setState({ session: null });
    const disabled = renderHookWithQuery(() => useLiveSensors({ systemId: "10" }));
    expect(disabled.result.current.fetchStatus).toBe("idle");
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const { result } = renderHookWithQuery(() =>
      useLiveSensors({ systemId: "10", lineId: "1" }),
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(spy).toHaveBeenCalledWith({ systemId: "10", lineId: "1" });
    expect(
      liveHistoryStore
        .getSnapshot()
        .some((point) => point.filterKey === "1|10"),
    ).toBe(true);
  });

  it("hooks de lecturas, estadísticas y rechazadas respetan enabled y delegan", async () => {
    const readingsSpy = vi
      .spyOn(sensorReadingUseCases, "listSystemReadings")
      .mockResolvedValue(makeReadingsPage());
    const rejectedSpy = vi
      .spyOn(sensorReadingUseCases, "listRejectedReadings")
      .mockResolvedValue(makeRejectedPage());
    const systemStatsSpy = vi
      .spyOn(sensorReadingUseCases, "getSystemReadingStats")
      .mockResolvedValue([makeStatsRow()]);
    const lineStatsSpy = vi
      .spyOn(sensorReadingUseCases, "getLineReadingStats")
      .mockResolvedValue([makeStatsRow()]);
    const statusSpy = vi
      .spyOn(sensorReadingUseCases, "getSystemOperationalStatus")
      .mockResolvedValue(makeStatus());
    const lineStatusSpy = vi
      .spyOn(sensorReadingUseCases, "listLineSystemStatus")
      .mockResolvedValue([makeStatus()]);

    const disabledReadings = renderHookWithQuery(() =>
      useSystemReadings("", { limit: 10 }),
    );
    expect(disabledReadings.result.current.fetchStatus).toBe("idle");
    const readings = renderHookWithQuery(() =>
      useSystemReadings("10", { limit: 10 }, { live: true }),
    );
    await waitFor(() => expect(readings.result.current.isSuccess).toBe(true));
    expect(readingsSpy).toHaveBeenCalledWith("10", { limit: 10 });

    const disabledRejected = renderHookWithQuery(() =>
      useRejectedReadings("10", { enabled: false }),
    );
    expect(disabledRejected.result.current.fetchStatus).toBe("idle");
    const rejected = renderHookWithQuery(() =>
      useRejectedReadings("10", { limit: 20, offset: 0 }),
    );
    await waitFor(() => expect(rejected.result.current.isSuccess).toBe(true));
    expect(rejectedSpy).toHaveBeenCalledWith("10", { limit: 20, offset: 0 });

    const statsDisabled = renderHookWithQuery(() =>
      useSystemReadingStats("10", { granularity: "day" }, false),
    );
    expect(statsDisabled.result.current.fetchStatus).toBe("idle");
    const stats = renderHookWithQuery(() =>
      useSystemReadingStats("10", { granularity: "day" }),
    );
    await waitFor(() => expect(stats.result.current.isSuccess).toBe(true));
    expect(systemStatsSpy).toHaveBeenCalledWith("10", { granularity: "day" });

    const lineStats = renderHookWithQuery(() =>
      useLineReadingStats("1", { sensorType: "temperature" }),
    );
    await waitFor(() => expect(lineStats.result.current.isSuccess).toBe(true));
    expect(lineStatsSpy).toHaveBeenCalledWith("1", { sensorType: "temperature" });

    const statusDisabled = renderHookWithQuery(() =>
      useSystemStatus("10", false),
    );
    expect(statusDisabled.result.current.fetchStatus).toBe("idle");
    const status = renderHookWithQuery(() => useSystemStatus("10"));
    await waitFor(() => expect(status.result.current.isSuccess).toBe(true));
    expect(statusSpy).toHaveBeenCalledWith("10");
    const lineStatus = renderHookWithQuery(() => useLineSystemStatus("1"));
    await waitFor(() => expect(lineStatus.result.current.isSuccess).toBe(true));
    expect(lineStatusSpy).toHaveBeenCalledWith("1");
  });

  it("useUpdateSystemStatus y useIngestReadings invalidan claves relacionadas", async () => {
    const updateSpy = vi
      .spyOn(sensorReadingUseCases, "updateSystemOperationalStatus")
      .mockResolvedValue(makeStatus({ operationalStatus: "faulty" }));
    const ingestSpy = vi
      .spyOn(sensorReadingUseCases, "ingestReadings")
      .mockResolvedValue({ accepted: 1, duplicates: 0, rejected: 0 });

    const update = renderHookWithQuery(() => useUpdateSystemStatus());
    const invalidateUpdate = vi.spyOn(update.client, "invalidateQueries");
    await update.result.current.mutateAsync({
      systemId: "10",
      status: "faulty",
    });
    expect(updateSpy).toHaveBeenCalledWith("10", "faulty");
    expect(invalidateUpdate).toHaveBeenCalledWith({
      queryKey: ["sensor-readings", "status"],
    });
    expect(invalidateUpdate).toHaveBeenCalledWith({ queryKey: ["systems"] });
    expect(invalidateUpdate).toHaveBeenCalledWith({ queryKey: ["sensors"] });
    expect(invalidateUpdate).toHaveBeenCalledWith({ queryKey: ["dashboard"] });

    const ingest = renderHookWithQuery(() => useIngestReadings());
    const invalidateIngest = vi.spyOn(ingest.client, "invalidateQueries");
    const readings = [
      {
        sensor_type: "temperature" as const,
        measured_at: "2026-06-15T10:00:00.000Z",
        value: 60,
      },
    ];
    await ingest.result.current.mutateAsync({ systemId: "10", readings });
    expect(ingestSpy).toHaveBeenCalledWith("10", readings);
    expect(invalidateIngest).toHaveBeenCalledWith({
      queryKey: ["sensor-readings"],
    });
    expect(invalidateIngest).toHaveBeenCalledWith({ queryKey: ["sensors"] });
    expect(invalidateIngest).toHaveBeenCalledWith({ queryKey: ["systems"] });
  });

  it("useLiveSensorHistory se suscribe al store y reacciona a nuevos registros", async () => {
    const { result } = renderHook(() => useLiveSensorHistory());
    const initial = result.current;
    act(() => {
      liveHistoryStore.record(
        "hook-test",
        "10",
        makeLiveSnapshot({
          timestamp: new Date("2026-06-15T10:00:05.000Z"),
        }),
      );
    });
    expect(result.current).not.toBe(initial);
    expect(result.current.at(-1)?.filterKey).toBe("hook-test");
  });
});

describe("SensorsPage", () => {
  const systems = [
    makeSystem({ id: "10", name: "Bomba", lineId: "1", lineName: "Línea 1" }),
    makeSystem({
      id: "11",
      name: "Motor",
      lineId: "2",
      lineName: "Línea 2",
      status: "in-risk",
    }),
  ];

  it("como jefe muestra filtros, kpis, monitoreo, histórico y detalle de sistema", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    const systemsSpy = vi
      .spyOn(systemUseCases, "getSystems")
      .mockResolvedValue(systems);
    const liveSpy = vi
      .spyOn(sensorUseCases, "getLiveSensors")
      .mockResolvedValue(makeLiveSnapshot());
    const historySpy = vi
      .spyOn(sensorUseCases, "getSensorSeries")
      .mockResolvedValue([makeSensorSeries()]);
    const getSystemSpy = vi
      .spyOn(systemUseCases, "getSystem")
      .mockResolvedValue(systems[0]!);
    const onSearchChange = vi.fn();
    const user = userEvent.setup();
    const { router } = renderWithProviders(
      <SensorsPage search={search} onSearchChange={onSearchChange} />,
      { path: "/sensors" },
    );
    expect(
      await screen.findByText("Sensores en vivo, tendencias y estado operativo"),
    ).toBeInTheDocument();
    expect((await screen.findAllByText("Bomba")).length).toBeGreaterThan(0);
    expect(systemsSpy).toHaveBeenCalledWith({ includeCriticality: false });
    expect(liveSpy).toHaveBeenCalledWith({ systemId: "10" });
    expect(historySpy).toHaveBeenCalledWith(
      { range: "24h", metric: "vibration" },
      { allLines: true, lineIds: ["1", "2"] },
    );

    // La tabla histórica permite abrir el detalle del sistema
    expect(await screen.findByText("Resumen histórico por sistema")).toBeInTheDocument();
    const table = screen.getByRole("table", { name: /Resumen histórico/ });
    await user.click(within(table).getByText("Bomba centrífuga"));
    expect(
      await screen.findByRole("dialog", { name: "Bomba" }),
    ).toBeInTheDocument();
    expect(getSystemSpy).toHaveBeenCalledWith("10");
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    // Cambios de filtros notifican el patch
    await user.selectOptions(screen.getByLabelText("Filtrar por línea"), "2");
    expect(onSearchChange).toHaveBeenCalledWith({ line: "2", system: "" });
    await user.click(screen.getByRole("button", { name: "Presión" }));
    expect(onSearchChange).toHaveBeenCalledWith({ metric: "pressure" });

    // Actualizar vuelve a consultar
    const liveCalls = liveSpy.mock.calls.length;
    await user.click(screen.getByRole("button", { name: "Actualizar" }));
    await waitFor(() =>
      expect(liveSpy.mock.calls.length).toBeGreaterThan(liveCalls),
    );

    await user.click(screen.getByRole("button", { name: /Lecturas y estado/ }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/sensors/readings"),
    );
  });

  it("muestra error del histórico y permite reintentar", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue(systems);
    vi.spyOn(sensorUseCases, "getLiveSensors").mockResolvedValue(makeLiveSnapshot());
    vi.spyOn(sensorUseCases, "getSensorSeries")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce([makeSensorSeries()]);
    const user = userEvent.setup();
    renderWithProviders(
      <SensorsPage search={search} onSearchChange={() => {}} />,
      { path: "/sensors" },
    );
    expect(
      await screen.findByText(/No fue posible recuperar el histórico/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByText("Resumen histórico por sistema"),
    ).toBeInTheDocument();
  });
});

describe("SensorsPage: alcance por rol y simulación opt-in", () => {
  it("como operario redirige a lecturas y estado sin consultar lecturas de sensores", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const systemsSpy = vi
      .spyOn(systemUseCases, "getSystems")
      .mockResolvedValue([]);
    const liveSpy = vi.spyOn(sensorUseCases, "getLiveSensors");
    const historySpy = vi.spyOn(sensorUseCases, "getSensorSeries");
    const { router } = renderWithProviders(
      <SensorsPage search={search} onSearchChange={() => {}} />,
      { path: "/sensors" },
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/sensors/readings"),
    );
    expect(systemsSpy).not.toHaveBeenCalled();
    expect(liveSpy).not.toHaveBeenCalled();
    expect(historySpy).not.toHaveBeenCalled();
  });

  it("la simulación es opt-in para técnico/admin y se activa solo con el botón", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue([]);
    vi.spyOn(sensorUseCases, "getLiveSensors").mockResolvedValue(
      makeLiveSnapshot({ systems: [] }),
    );
    vi.spyOn(sensorUseCases, "getSensorSeries").mockResolvedValue([]);
    const user = userEvent.setup();
    renderWithProviders(
      <SensorsPage search={search} onSearchChange={() => {}} />,
      { path: "/sensors" },
    );
    expect(await screen.findByRole("button", { name: /Simular lecturas/ })).toBeInTheDocument();
    const simulation = vi.mocked(useSensorAutoSimulation);
    expect(simulation).toHaveBeenLastCalledWith(false);
    await user.click(screen.getByRole("button", { name: /Simular lecturas/ }));
    expect(simulation).toHaveBeenLastCalledWith(true);
    await user.click(screen.getByRole("button", { name: /Detener simulación/ }));
    expect(simulation).toHaveBeenLastCalledWith(false);
  });
});

describe("SensorsReadingsPage", () => {
  const line = makeLine({ id: "1", name: "Línea 1" });
  const systems = [
    makeSystem({ id: "10", name: "Bomba", lineId: "1", lineName: "Línea 1" }),
    makeSystem({ id: "11", name: "Motor", lineId: "1", lineName: "Línea 1" }),
  ];

  function setupReadMocks() {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([line]);
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue(systems);
    const readingsSpy = vi
      .spyOn(sensorReadingUseCases, "listSystemReadings")
      .mockResolvedValue(makeReadingsPage({ total: 120 }));
    vi.spyOn(sensorReadingUseCases, "listRejectedReadings").mockResolvedValue(
      makeRejectedPage(),
    );
    const systemStatsSpy = vi
      .spyOn(sensorReadingUseCases, "getSystemReadingStats")
      .mockResolvedValue([makeStatsRow()]);
    vi.spyOn(sensorReadingUseCases, "getLineReadingStats").mockResolvedValue([
      makeStatsRow({ idSystem: "10", periodStart: null, count: 5 }),
    ]);
    vi.spyOn(sensorReadingUseCases, "getSystemOperationalStatus").mockResolvedValue(
      makeStatus(),
    );
    vi.spyOn(sensorReadingUseCases, "listLineSystemStatus").mockResolvedValue([
      makeStatus(),
      makeStatus({ idSystem: "11", operationalStatus: "stopped" }),
    ]);
    return { readingsSpy, systemStatsSpy };
  }

  it("como técnico muestra todos los paneles y permite cambiar estado y filtrar", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const { readingsSpy, systemStatsSpy } = setupReadMocks();
    const updateSpy = vi
      .spyOn(sensorReadingUseCases, "updateSystemOperationalStatus")
      .mockResolvedValue(makeStatus({ operationalStatus: "faulty" }));
    const user = userEvent.setup();
    renderWithProviders(<SensorsReadingsPage />, {
      path: "/sensors/readings",
    });
    expect(
      await screen.findByText("Lecturas y estado de sensores"),
    ).toBeInTheDocument();
    // Paneles cargados
    expect(await screen.findByText("Últimas lecturas recibidas")).toBeInTheDocument();
    expect(await screen.findByText("Lecturas crudas del sistema")).toBeInTheDocument();
    expect(await screen.findByText("Estadísticas del sistema")).toBeInTheDocument();
    expect(await screen.findByText("Estadísticas de la línea")).toBeInTheDocument();
    expect(await screen.findByText("Estado operativo")).toBeInTheDocument();
    expect(await screen.findByText("Estado de sistemas de la línea")).toBeInTheDocument();
    expect(await screen.findByText("Enviar lecturas de prueba")).toBeInTheDocument();
    expect(await screen.findByText("Lecturas rechazadas")).toBeInTheDocument();
    expect(await screen.findByText("Fuera de rango")).toBeInTheDocument();
    expect((await screen.findAllByText(/61,5/)).length).toBeGreaterThan(0);

    // Cambio de filtros
    await user.selectOptions(
      screen.getByLabelText("Filtrar por tipo de sensor"),
      "vibration",
    );
    await waitFor(() =>
      expect(readingsSpy).toHaveBeenCalledWith("10", {
        sensorType: "vibration",
        limit: 50,
        offset: 0,
      }),
    );
    await user.selectOptions(
      screen.getByLabelText("Agrupación de estadísticas"),
      "day",
    );
    await waitFor(() =>
      expect(systemStatsSpy).toHaveBeenCalledWith("10", {
        sensorType: "vibration",
        granularity: "day",
      }),
    );

    // Paginación
    await user.selectOptions(screen.getByLabelText("Lecturas por página"), "100");
    await waitFor(() =>
      expect(readingsSpy).toHaveBeenCalledWith("10", {
        sensorType: "vibration",
        limit: 100,
        offset: 0,
      }),
    );
    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await waitFor(() =>
      expect(readingsSpy).toHaveBeenCalledWith("10", {
        sensorType: "vibration",
        limit: 100,
        offset: 100,
      }),
    );
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    await waitFor(() =>
      expect(readingsSpy).toHaveBeenCalledWith("10", {
        sensorType: "vibration",
        limit: 100,
        offset: 0,
      }),
    );

    // Tiempo real
    const liveCheckbox = screen.getByRole("checkbox", { name: "Tiempo real (1 s)" });
    await user.click(liveCheckbox);
    expect(await screen.findByText("Pausado")).toBeInTheDocument();
    await user.click(liveCheckbox);
    expect(await screen.findByText("En vivo")).toBeInTheDocument();

    // Estado operativo
    await user.selectOptions(
      screen.getByLabelText("Nuevo estado operativo"),
      "faulty",
    );
    await user.click(screen.getByRole("button", { name: "Cambiar estado" }));
    await waitFor(() =>
      expect(updateSpy).toHaveBeenCalledWith("10", "faulty"),
    );
    expect(useToastStore.getState().toasts.at(-1)).toMatchObject({
      title: "Estado operativo actualizado",
      tone: "success",
    });

    // Selección de sistema desde la lista de estados de la línea
    await user.click(
      await screen.findByRole("button", { name: /Motor/ }),
    );
    await waitFor(() =>
      expect(
        sensorReadingUseCases.getSystemOperationalStatus,
      ).toHaveBeenCalledWith("11"),
    );
  });

  it("permite construir un lote, validar errores, quitarlo y enviarlo", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    setupReadMocks();
    const ingestSpy = vi
      .spyOn(sensorReadingUseCases, "ingestReadings")
      .mockResolvedValue({ accepted: 1, duplicates: 0, rejected: 0 });
    const user = userEvent.setup();
    renderWithProviders(<SensorsReadingsPage />, {
      path: "/sensors/readings",
    });
    expect(await screen.findByText("Enviar lecturas de prueba")).toBeInTheDocument();
    expect(
      await screen.findByText("El lote está vacío. Agrega al menos una lectura para enviarla."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Enviar lote \(0\)/ })).toBeDisabled();

    // Cambio de tipo de sensor y unidad del borrador
    await user.selectOptions(screen.getByLabelText("Sensor"), "pressure");
    expect(screen.getByLabelText(/Valor \(kPa\)/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Sensor"), "temperature");
    expect(screen.getByLabelText(/Valor \(°C\)/)).toBeInTheDocument();

    // Fecha inválida
    const dateInput = screen.getByLabelText("Fecha de medición");
    await user.clear(dateInput);
    await user.click(screen.getByRole("button", { name: "Agregar al lote" }));
    expect(
      await screen.findByText("Ingresa una fecha de medición válida."),
    ).toBeInTheDocument();

    // Restaurar fecha válida y valor fuera de rango
    const now = new Date();
    const pad = (value: number) => String(value).padStart(2, "0");
    const localDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
    fireEvent.change(dateInput, { target: { value: localDate } });
    const valueInput = screen.getByLabelText(/Valor \(°C\)/);
    await user.clear(valueInput);
    await user.type(valueInput, "-500");
    await user.click(screen.getByRole("button", { name: "Agregar al lote" }));
    expect(
      await screen.findByText(/Valor fuera del rango plausible/),
    ).toBeInTheDocument();

    // Valor válido y agregar
    await user.clear(valueInput);
    await user.type(valueInput, "60");
    await user.click(screen.getByRole("button", { name: "Agregar al lote" }));
    expect(await screen.findByText(/Enviar lote \(1\)/)).toBeEnabled();

    // Quitar lectura
    await user.click(screen.getByRole("button", { name: "Quitar lectura 1" }));
    expect(
      await screen.findByText("El lote está vacío. Agrega al menos una lectura para enviarla."),
    ).toBeInTheDocument();

    // Agregar de nuevo, limpiar el lote y volver a agregar para enviar
    await user.click(screen.getByRole("button", { name: "Agregar al lote" }));
    await user.click(await screen.findByRole("button", { name: "Limpiar" }));
    expect(
      await screen.findByText("El lote está vacío. Agrega al menos una lectura para enviarla."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Agregar al lote" }));
    await user.click(await screen.findByRole("button", { name: /Enviar lote \(1\)/ }));
    await waitFor(() =>
      expect(ingestSpy).toHaveBeenCalledWith("10", [
        {
          sensor_type: "temperature",
          measured_at: expect.any(String),
          value: 60,
        },
      ]),
    );
    expect(useToastStore.getState().toasts.at(-1)).toMatchObject({
      title: "Lote enviado",
      description: "Aceptadas: 1 · duplicadas: 0 · rechazadas: 0.",
      tone: "success",
    });
    expect(
      await screen.findByText("El lote está vacío. Agrega al menos una lectura para enviarla."),
    ).toBeInTheDocument();
  });

  it("como jefe solo lectura no muestra paneles de gestión y como operario avisa falta de acceso", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    setupReadMocks();
    const { unmount } = renderWithProviders(<SensorsReadingsPage />, {
      path: "/sensors/readings",
    });
    expect(await screen.findByText("Lecturas crudas del sistema")).toBeInTheDocument();
    expect(screen.queryByText("Enviar lecturas de prueba")).not.toBeInTheDocument();
    expect(screen.queryByText("Lecturas rechazadas")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Nuevo estado operativo"),
    ).not.toBeInTheDocument();
    unmount();

    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    renderWithProviders(<SensorsReadingsPage />, {
      path: "/sensors/readings",
    });
    expect(
      await screen.findByText(
        /Tu rol puede consultar el estado operativo de los sistemas, pero no las lecturas crudas/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Lecturas crudas del sistema")).not.toBeInTheDocument();
    expect(await screen.findByText("Estado de sistemas de la línea")).toBeInTheDocument();
  });

  it("muestra estados de error y reintentos en los paneles", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([line]);
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue(systems);
    const readingsSpy = vi
      .spyOn(sensorReadingUseCases, "listSystemReadings")
      .mockRejectedValue(new AppError("X", "sin lecturas"));
    const rejectedSpy = vi
      .spyOn(sensorReadingUseCases, "listRejectedReadings")
      .mockRejectedValue(new AppError("X", "sin rechazadas"));
    const systemStatsSpy = vi
      .spyOn(sensorReadingUseCases, "getSystemReadingStats")
      .mockRejectedValue(new AppError("X", "sin estadísticas"));
    const lineStatsSpy = vi
      .spyOn(sensorReadingUseCases, "getLineReadingStats")
      .mockRejectedValue(new AppError("X", "sin estadísticas línea"));
    const statusSpy = vi
      .spyOn(sensorReadingUseCases, "getSystemOperationalStatus")
      .mockRejectedValue(new AppError("X", "sin estado"));
    const lineStatusSpy = vi
      .spyOn(sensorReadingUseCases, "listLineSystemStatus")
      .mockRejectedValue(new AppError("X", "sin estados"));
    const user = userEvent.setup();
    renderWithProviders(<SensorsReadingsPage />, {
      path: "/sensors/readings",
    });
    expect(
      await screen.findByText("No fue posible cargar las lecturas crudas."),
    ).toBeInTheDocument();
    expect(screen.getByText(/No fue posible cargar las lecturas rechazadas/)).toBeInTheDocument();
    expect(screen.getByText("No fue posible calcular las estadísticas del sistema.")).toBeInTheDocument();
    expect(screen.getByText("No fue posible consultar el estado del sistema.")).toBeInTheDocument();
    const before = {
      readings: readingsSpy.mock.calls.length,
      rejected: rejectedSpy.mock.calls.length,
      systemStats: systemStatsSpy.mock.calls.length,
      lineStats: lineStatsSpy.mock.calls.length,
      status: statusSpy.mock.calls.length,
      lineStatus: lineStatusSpy.mock.calls.length,
    };
    const retryCount = screen.getAllByRole("button", { name: "Reintentar" }).length;
    for (let index = 0; index < retryCount; index += 1) {
      await user.click(
        screen.getAllByRole("button", { name: "Reintentar" })[index]!,
      );
    }
    await waitFor(() => {
      expect(readingsSpy.mock.calls.length).toBeGreaterThan(before.readings);
      expect(rejectedSpy.mock.calls.length).toBeGreaterThan(before.rejected);
      expect(systemStatsSpy.mock.calls.length).toBeGreaterThan(before.systemStats);
      expect(lineStatsSpy.mock.calls.length).toBeGreaterThan(before.lineStats);
      expect(statusSpy.mock.calls.length).toBeGreaterThan(before.status);
      expect(lineStatusSpy.mock.calls.length).toBeGreaterThan(before.lineStatus);
    });
  });

  it("refresca todas las consultas con el botón Actualizar", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    const { readingsSpy } = setupReadMocks();
    const user = userEvent.setup();
    renderWithProviders(<SensorsReadingsPage />, {
      path: "/sensors/readings",
    });
    await screen.findByText("Lecturas crudas del sistema");
    const before = readingsSpy.mock.calls.length;
    await user.click(screen.getByRole("button", { name: "Actualizar" }));
    await waitFor(() =>
      expect(readingsSpy.mock.calls.length).toBeGreaterThan(before),
    );
  });
});

