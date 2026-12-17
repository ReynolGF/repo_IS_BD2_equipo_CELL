import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReportChartCard } from "./presentation/components/ReportChartCard";
import { ReportLayout } from "./presentation/components/ReportLayout";
import { ReportPageTemplate } from "./presentation/components/ReportPageTemplate";
import { ReportSummary } from "./presentation/components/ReportSummary";
import { EquipmentSeverityChart } from "./presentation/components/charts/EquipmentSeverityChart";
import { HorizontalBarSummary } from "./presentation/components/charts/HorizontalBarSummary";
import { OperatorComplianceChart } from "./presentation/components/charts/OperatorComplianceChart";
import { ReportPieChart } from "./presentation/components/charts/ReportPieChart";
import { SystemSeverityChart } from "./presentation/components/charts/SystemSeverityChart";
import { PlanPerformance } from "./presentation/components/charts/PlanPerformance";
import { ReinspectionReport } from "./presentation/components/charts/ReinspectionReport";
import {
  CRITICALITY_COLORS,
  CRITICALITY_DISPLAY_ORDER,
  PIE_TONE_COLORS,
  SYSTEM_PIE_TONES,
  TASK_TYPE_COLORS,
} from "./presentation/components/charts/chartTheme";
import { ReportsIndexPage } from "./presentation/pages/ReportsIndexPage";
import { GeneratedPlansPage } from "./presentation/pages/GeneratedPlansPage";
import { MostExecutedTasksPage } from "./presentation/pages/MostExecutedTasksPage";
import { ValidatedPlansPage } from "./presentation/pages/ValidatedPlansPage";
import { OperatorPerformancePage } from "./presentation/pages/OperatorPerformancePage";
import { PlanPerformancePage } from "./presentation/pages/PlanPerformancePage";
import { CriticalityReinspectionsPage } from "./presentation/pages/CriticalityReinspectionsPage";
import { reportUseCases } from "./composition";
import { lineUseCases } from "#/features/lines/composition";
import { renderWithProviders } from "#/test/render";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import { AppError } from "#/shared/errors/AppError";
import {
  makeCriticalityReport,
  makeExecutedTasksReport,
  makeGeneratedPlansReport,
  makeLine,
  makeOperatorSeverityReport,
  makePlanPerformanceReport,
  makeSession,
  makeValidatedPlansReport,
  userForRole,
} from "#/test/factories";
import type { UseQueryResult } from "@tanstack/react-query";
import { TASK_TYPE_LABELS } from "#/shared/types/domain";

beforeEach(() => {
  useSessionStore.setState({
    session: makeSession({ user: userForRole("admin") }),
  });
  useToastStore.setState({ toasts: [] });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  URL.createObjectURL = vi.fn(() => "blob:reporte");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
    makeLine({ id: "1", name: "Línea 1" }),
    makeLine({ id: "2", name: "Línea 2" }),
  ]);
});

describe("chartTheme", () => {
  it("expone orden, colores y tonos de gráficos", () => {
    expect(CRITICALITY_DISPLAY_ORDER).toEqual(["high", "medium", "low"]);
    expect(CRITICALITY_COLORS).toEqual({
      high: "var(--criticality-alta)",
      medium: "var(--criticality-media)",
      low: "var(--criticality-baja)",
    });
    expect(TASK_TYPE_COLORS).toEqual({
      preventive: "var(--type-preventivo)",
      corrective: "var(--type-correctivo)",
      predictive: "var(--type-predictivo)",
    });
    expect(SYSTEM_PIE_TONES).toEqual([
      "system-1",
      "system-2",
      "system-3",
      "system-4",
      "system-5",
      "system-6",
    ]);
    expect(PIE_TONE_COLORS["system-6"]).toBe("var(--success)");
    expect(PIE_TONE_COLORS.preventive).toBe("var(--type-preventivo)");
  });
});

describe("componentes de reportes", () => {
  it("ReportChartCard muestra título, subtítulo, acción y contenido", () => {
    render(
      <ReportChartCard
        title="Gráfico"
        subtitle="Subtítulo"
        action={<button type="button">Acción</button>}
      >
        <p>Contenido</p>
      </ReportChartCard>,
    );
    expect(screen.getByRole("heading", { name: "Gráfico" })).toBeInTheDocument();
    expect(screen.getByText("Subtítulo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Acción" })).toBeInTheDocument();
    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("ReportSummary muestra etiquetas, valores y ayuda opcional", () => {
    render(
      <ReportSummary
        items={[
          { label: "Planes", value: "3" },
          { label: "Período", value: "30 días", helper: "ventana" },
        ]}
      />,
    );
    expect(screen.getByText("Planes")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Período")).toBeInTheDocument();
    expect(screen.getByText("30 días")).toBeInTheDocument();
    expect(screen.getByText("ventana")).toBeInTheDocument();
  });

  it("ReportLayout muestra filtros, resumen, exportación y nota en ambos estados", async () => {
    const onFilterChange = vi.fn();
    const onExportPdf = vi.fn();
    const user = userEvent.setup();
    const first = renderWithProviders(
      <ReportLayout
        title="Reporte"
        description="Descripción"
        reportLabel="Reporte 01"
        lineId=""
        days={90}
        lineOptions={[
          ["1", "Línea 1"],
          ["2", "Línea 2"],
        ]}
        onFilterChange={onFilterChange}
        filterControls={<span>Control extra</span>}
        disclaimer="Nota legal"
        onExportPdf={onExportPdf}
        isExporting={false}
        exportDisabled={false}
      >
        <p>Hijo</p>
      </ReportLayout>,
      { path: "/reports/generated-plans" },
    );
    expect(await screen.findByRole("heading", { name: "Reporte" })).toBeInTheDocument();
    expect(screen.getByText("Reporte 01")).toBeInTheDocument();
    expect(screen.getByText("Descripción")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Todos los reportes/ })).toHaveAttribute(
      "href",
      "/reports",
    );
    expect(screen.getAllByText(/Todas las líneas autorizadas/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/últimos 90 días/).length).toBeGreaterThan(0);
    expect(screen.getByText("Control extra")).toBeInTheDocument();
    expect(screen.getByText("Nota legal")).toBeInTheDocument();
    expect(screen.getByText("Hijo")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Filtrar reporte por línea"), "2");
    expect(onFilterChange).toHaveBeenLastCalledWith({ lineId: "2" });
    await user.selectOptions(screen.getByLabelText("Período del reporte"), "365");
    expect(onFilterChange).toHaveBeenLastCalledWith({ days: 365 });
    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    expect(onExportPdf).toHaveBeenCalledOnce();
    first.unmount();

    renderWithProviders(
      <ReportLayout
        title="Reporte"
        description="Descripción"
        reportLabel="Reporte 01"
        lineId="1"
        days={30}
        lineOptions={[["1", "Línea 1"]]}
        onFilterChange={onFilterChange}
        disclaimer="Nota legal"
        onExportPdf={onExportPdf}
        isExporting
        exportDisabled
      >
        <p>Hijo</p>
      </ReportLayout>,
      { path: "/reports/generated-plans" },
    );
    expect((await screen.findAllByText(/Línea 1/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/últimos 30 días/).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Generando PDF/ })).toBeDisabled();
  });

  it("ReportPageTemplate muestra carga, error con reintento y contenido por render prop", async () => {
    const update = vi.fn();
    const onExportPdf = vi.fn();
    const filters = {
      lineId: "",
      days: 90 as const,
      lineOptions: [["1", "Línea 1"] as [string, string]],
      update,
    };
    const refetch = vi.fn();
    const baseQuery = {
      isPending: true,
      isError: false,
      refetch,
      data: undefined,
    };
    const baseProps = {
      filters,
      onExportPdf,
      isExporting: false,
      exportDisabled: false,
      reportLabel: "Reporte",
      title: "Título",
      description: "Desc",
      disclaimer: "Nota",
      loadingLabel: "Cargando reporte.",
      errorMessage: "Error de reporte.",
      children: (report: { value: string }) => <p>Dato: {report.value}</p>,
    };
    const user = userEvent.setup();
    const first = renderWithProviders(
      <ReportPageTemplate
        {...baseProps}
        reportQuery={baseQuery as unknown as UseQueryResult<{ value: string }>}
        report={undefined}
      />,
      { path: "/reports/x" },
    );
    expect(await screen.findByText("Cargando reporte.")).toBeInTheDocument();
    first.unmount();

    const second = renderWithProviders(
      <ReportPageTemplate
        {...baseProps}
        reportQuery={
          {
            ...baseQuery,
            isPending: false,
            isError: true,
          } as unknown as UseQueryResult<{ value: string }>
        }
        report={undefined}
      />,
      { path: "/reports/x" },
    );
    expect(await screen.findByText("Error de reporte.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(refetch).toHaveBeenCalled();
    second.unmount();

    renderWithProviders(
      <ReportPageTemplate
        {...baseProps}
        reportQuery={
          {
            ...baseQuery,
            isPending: false,
            isError: false,
          } as unknown as UseQueryResult<{ value: string }>
        }
        report={{ value: "ok" }}
      />,
      { path: "/reports/x" },
    );
    expect(await screen.findByText("Dato: ok")).toBeInTheDocument();
  });

  it("EquipmentSeverityChart dibuja resumen accesible y estado vacío", () => {
    const { rerender } = render(
      <EquipmentSeverityChart
        equipment={[
          {
            name: "Bomba",
            line: "Línea 1",
            counts: { high: 2, medium: 1, low: 0 },
          },
        ]}
      />,
    );
    const chart = screen.getByRole("img", {
      name: /Tareas ejecutadas por equipo y criticidad: Bomba \(Línea 1\): alta 2, media 1, baja 0/,
    });
    expect(chart).toBeInTheDocument();
    expect(screen.getByText("Bomba")).toBeInTheDocument();
    expect(screen.getByText("Línea 1")).toBeInTheDocument();
    rerender(<EquipmentSeverityChart equipment={[]} title="Vacío" />);
    expect(
      screen.getByText("No hay equipos con ejecuciones para los filtros seleccionados."),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Vacío: sin equipos/ })).toBeInTheDocument();
  });

  it("HorizontalBarSummary resume filas con porcentaje, detalle y vacío", () => {
    const { rerender } = render(
      <HorizontalBarSummary
        data={[
          { label: "Bomba", value: 5, detail: "detalle" },
          { label: "Meta", value: 50, percent: true },
        ]}
        ariaLabel="Distribución"
      />,
    );
    expect(
      screen.getByRole("img", { name: "Distribución: Bomba: 5, Meta: 50%" }),
    ).toBeInTheDocument();
    expect(screen.getByText("detalle")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    rerender(
      <HorizontalBarSummary data={[]} ariaLabel="Sin datos" title="Vacío" />,
    );
    expect(
      screen.getByText("Sin datos para los filtros seleccionados."),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Sin datos: sin datos" })).toBeInTheDocument();
  });

  it("OperatorComplianceChart calcula promedio, barras y vacío", () => {
    const { rerender } = render(
      <OperatorComplianceChart
        criticality="high"
        operators={[
          { name: "Carlos", assigned: 2, completed: 1, rate: 50 },
          { name: "Diana", assigned: 0, completed: 0, rate: 0 },
        ]}
      />,
    );
    expect(
      screen.getByRole("img", {
        name: "Cumplimiento de intervenciones de criticidad Alta: 50%. Carlos 50%, Diana 0%",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("1/2 cumplidas · 50%")).toBeInTheDocument();
    expect(screen.getByTitle("Carlos: 50% (1/2)")).toBeInTheDocument();
    rerender(<OperatorComplianceChart criticality="low" operators={[]} />);
    expect(
      screen.getByText(
        "No hay intervenciones de criticidad baja registradas en el alcance.",
      ),
    ).toBeInTheDocument();
  });

  it("ReportPieChart cubre datos vacíos, un solo segmento, múltiples y sin leyenda", () => {
    const { container, rerender } = render(
      <ReportPieChart
        data={[
          { label: "Preventivo", value: 2, tone: "preventive" },
          { label: "Correctivo", value: 1, tone: "corrective" },
          { label: "Predictivo", value: 0, tone: "predictive" },
        ]}
        ariaLabel="Distribución"
      />,
    );
    expect(
      screen.getByRole("img", {
        name: "Distribución: Preventivo 67%, Correctivo 33%, Predictivo 0%",
      }),
    ).toBeInTheDocument();
    expect(container.querySelectorAll("path")).toHaveLength(2);
    expect(screen.getAllByText("67%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("33%").length).toBeGreaterThan(0);

    rerender(
      <ReportPieChart
        data={[{ label: "Único", value: 5, tone: "preventive" }]}
        ariaLabel="Único"
        showLegend={false}
      />,
    );
    expect(screen.getByRole("img", { name: "Único: Único 100%" })).toBeInTheDocument();
    expect(container.querySelector("circle")).not.toBeNull();
    expect(container.querySelector("figcaption")).toBeNull();

    rerender(
      <ReportPieChart
        data={[{ label: "Vacío", value: 0, tone: "corrective" }]}
        ariaLabel="Vacío"
      />,
    );
    expect(screen.getByRole("img", { name: "Vacío: Vacío 0%" })).toBeInTheDocument();
    expect(container.querySelector("circle")).not.toBeNull();
  });

  it("SystemSeverityChart omite render sin conteos, dibuja sistemas y muestra vacío", () => {
    const { container, rerender } = render(
      <SystemSeverityChart
        systems={[{ name: "Bomba", counts: null }]}
      />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(
      <SystemSeverityChart
        systems={[
          { name: "Bomba", counts: { high: 2, medium: 1, low: 0 } },
        ]}
      />,
    );
    expect(
      screen.getByRole("img", {
        name: "Tareas por sistema y criticidad: Bomba: alta 2, media 1, baja 0",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Bomba")).toBeInTheDocument();
    expect(screen.getAllByTitle(/Bomba ·/).length).toBe(3);

    rerender(<SystemSeverityChart systems={[]} />);
    expect(
      screen.getByText("El plan no tiene sistemas con tareas."),
    ).toBeInTheDocument();
  });

  it("PlanPerformance muestra vacío y tarjetas con sistemas, pies y metadatos", () => {
    const { rerender } = render(<PlanPerformance plans={[]} />);
    expect(
      screen.getByText("No hay planes con tareas para los filtros seleccionados."),
    ).toBeInTheDocument();

    const report = makePlanPerformanceReport();
    const plans = report.plans.map((plan) => ({
      ...plan,
      mix: plan.mix.map((item) => ({
        label: TASK_TYPE_LABELS[item.type],
        value: item.value,
        tone: item.type,
      })),
      systemShare: plan.systemShare.map((item, index) => ({
        label: item.name,
        value: item.value,
        tone: SYSTEM_PIE_TONES[index % SYSTEM_PIE_TONES.length]!,
      })),
    }));
    rerender(<PlanPerformance plans={plans} />);
    expect(screen.getByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.getByText("Línea 1")).toBeInTheDocument();
    expect(screen.getByText("Aprobado")).toBeInTheDocument();
    expect(screen.getByText("Creador: Laura Técnica")).toBeInTheDocument();
    expect(
      screen.getByText("Sistemas cubiertos: 1 / 2 solicitados"),
    ).toBeInTheDocument();
    expect(screen.getByText("Total de tareas")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /Distribución por tipo de mantenimiento del plan PM-2026-007/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /Distribución de tareas por sistema del plan PM-2026-007/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /Tareas por sistema y criticidad: Bomba: alta 1, media 1, baja 1/,
      }),
    ).toBeInTheDocument();

    rerender(
      <PlanPerformance
        plans={[
          {
            ...plans[0]!,
            name: "Plan especial",
            reasons: ["Cobertura baja", "Mezcla desigual"],
            systemsCovered: null,
            systemsCoverageRequested: 4,
            systems: [{ name: "Bomba", counts: null }],
          },
        ]}
      />,
    );
    expect(screen.getByText("Plan especial")).toBeInTheDocument();
    expect(
      screen.getByText("Motivos de desequilibrio: Cobertura baja; Mezcla desigual"),
    ).toBeInTheDocument();
    expect(screen.getByText("Sistemas cubiertos: — / 4 solicitados")).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: /Tareas por sistema y criticidad/ }),
    ).not.toBeInTheDocument();
  });

  it("ReinspectionReport muestra vacío, tarjeta completa y estados sin datos", () => {
    const { rerender } = render(<ReinspectionReport lines={[]} />);
    expect(
      screen.getByText("No hay líneas de producción para los filtros seleccionados."),
    ).toBeInTheDocument();

    const report = makeCriticalityReport();
    rerender(<ReinspectionReport lines={report.lines} />);
    expect(screen.getByRole("heading", { level: 3, name: "Línea 1" })).toBeInTheDocument();
    expect(screen.getByText("3/4 intervenciones cumplidas")).toBeInTheDocument();
    expect(screen.getByText("0.900")).toBeInTheDocument();
    expect(screen.getAllByText(/fuerte positiva/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/4 intervenciones/).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("img", { name: "Cumplimiento de criticidad Alta: 100%" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Preventivo").length).toBeGreaterThan(0);
    expect(
      screen.getByText("No hay tareas planificadas para esta línea."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Esta línea no registra reinspecciones solicitadas."),
    ).toBeInTheDocument();

    rerender(
      <ReinspectionReport
        lines={[
          {
            ...report.lines[0]!,
            correlation: {
              interventions: 0,
              coefficient: null,
              interpretation: "datos insuficientes",
            },
            taskTypes: [],
            tasks: [
              {
                taskId: "100",
                title: "Revisar bomba",
                lineName: "Línea 1",
                system: "Bomba",
                type: "preventive",
                criticality: "high",
                authorName: "Laura",
                assigned: 5,
                completed: 3,
                nonCompliance: 40,
              },
            ],
            gaps: [
              {
                operatorId: "Línea 1|Carlos",
                operatorName: "Carlos",
                shiftName: "Mañana",
                operatorRate: 50,
                shiftAverage: 38,
                gap: 12,
                reinspections: 2,
                shiftOperators: 2,
              },
              {
                operatorId: "Línea 1|Diana",
                operatorName: "Diana",
                shiftName: "—",
                operatorRate: 10,
                shiftAverage: 0,
                gap: 10,
                reinspections: 1,
                shiftOperators: null,
              },
            ],
          },
        ]}
      />,
    );
    expect(screen.getByText("sin dato")).toBeInTheDocument();
    expect(
      screen.getByText("Sin intervenciones por tipo de tarea en el período."),
    ).toBeInTheDocument();
    expect(screen.getByRole("table", { name: /Tareas con mayor/ })).toHaveTextContent(
      "Revisar bomba",
    );
    expect(screen.getByText("40%")).toBeInTheDocument();
    expect(screen.getByText(/2 operarios en el turno/)).toBeInTheDocument();
    expect(screen.getByText("Brecha 12 pts")).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: "Carlos: 50% frente a 38% del turno; brecha 12 puntos",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Diana")).toBeInTheDocument();
  });
});

describe("ReportsIndexPage", () => {
  it("enlaza los seis reportes con sus tarjetas y nota", async () => {
    renderWithProviders(<ReportsIndexPage />, { path: "/reports" });
    expect(
      await screen.findByRole("heading", { name: "Reportes de mantenimiento" }),
    ).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(6);
    const hrefs = links.map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(
      expect.arrayContaining([
        expect.stringContaining("/reports/generated-plans"),
        expect.stringContaining("/reports/most-executed-tasks"),
        expect.stringContaining("/reports/validated-plans"),
        expect.stringContaining("/reports/operator-performance"),
        expect.stringContaining("/reports/plan-performance"),
        expect.stringContaining("/reports/criticality-reinspections"),
      ]),
    );
    expect(
      screen.getByText(/Datos desde la API y el alcance de tu rol/),
    ).toBeInTheDocument();
  });
});

describe("páginas de reportes", () => {
  it("GeneratedPlansPage muestra datos, filtra, ordena y exporta", async () => {
    const spy = vi
      .spyOn(reportUseCases, "getGeneratedPlans")
      .mockResolvedValue(makeGeneratedPlansReport());
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValue({ blob: new Blob(["pdf"]), filename: "reporte.pdf" });
    const user = userEvent.setup();
    renderWithProviders(<GeneratedPlansPage />, {
      path: "/reports/generated-plans",
    });
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith({ days: 90 });
    expect(screen.getByText("Planes generados")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Cantidad de planes generados por línea/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: /Planes generados automáticamente/ }),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Período del reporte"), "30");
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith({ days: 30 }),
    );
    await user.selectOptions(screen.getByLabelText("Filtrar reporte por línea"), "1");
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith({ days: 30, lineId: "1" }),
    );

    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    await waitFor(() =>
      expect(exportSpy).toHaveBeenCalledWith({
        kind: "line-plans",
        params: { id_line: "1" },
        sortBy: "creation_date",
        order: "desc",
      }),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Exportar PDF" })).toBeEnabled(),
    );
    await user.click(screen.getByRole("button", { name: "Ordenar por Plan" }));
    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    await waitFor(() =>
      expect(exportSpy).toHaveBeenLastCalledWith({
        kind: "line-plans",
        params: { id_line: "1" },
        sortBy: "id_plan",
        order: "asc",
      }),
    );
  });

  it("GeneratedPlansPage cubre estado vacío y error con reintento", async () => {
    vi.spyOn(reportUseCases, "getGeneratedPlans")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(
        makeGeneratedPlansReport({
          rows: [],
          chart: [],
          summary: { plans: 0, tasks: 0, lines: 0 },
        }),
      );
    const user = userEvent.setup();
    renderWithProviders(<GeneratedPlansPage />, {
      path: "/reports/generated-plans",
    });
    expect(
      await screen.findByText("No fue posible generar el reporte de planes."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByText(
        "No se generaron planes en el período y línea seleccionados.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sin datos para los filtros seleccionados."),
    ).toBeInTheDocument();
  });

  it("MostExecutedTasksPage muestra ranking, equipo, período y exporta", async () => {
    const spy = vi
      .spyOn(reportUseCases, "getMostExecutedTasks")
      .mockResolvedValue(makeExecutedTasksReport());
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValue({ blob: new Blob(["pdf"]), filename: "t.pdf" });
    const user = userEvent.setup();
    renderWithProviders(<MostExecutedTasksPage />, {
      path: "/reports/most-executed-tasks",
    });
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith({ days: 90 });
    expect(
      screen.getByRole("img", { name: /Tareas ejecutadas por equipo y criticidad/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("66,7%")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    await waitFor(() =>
      expect(exportSpy).toHaveBeenCalledWith({
        kind: "top-tasks",
        params: { id_line: "1", limit: 100 },
        sortBy: "executions",
        order: "desc",
      }),
    );
    await user.selectOptions(screen.getByLabelText("Filtrar reporte por línea"), "2");
    await waitFor(() =>
      expect(spy).toHaveBeenLastCalledWith({ days: 90, lineId: "2" }),
    );
  });

  it("GeneratedPlansPage ordena todas las columnas con varias filas y cubre variantes de balance y sistemas", async () => {
    const baseRow = makeGeneratedPlansReport().rows[0]!;
    const report = makeGeneratedPlansReport({
      rows: [
        {
          ...baseRow,
          id: "7",
          code: "PM-2026-007",
          lineName: "Línea 1",
          createdByName: "Laura",
          createdAt: new Date(2026, 5, 1),
          status: "borrador",
          criticality: "medium",
          tasksCount: 10,
          balance: true,
          systems: ["Bomba"],
        },
        {
          ...baseRow,
          id: "8",
          code: "PM-2026-008",
          lineName: "Línea 2",
          createdByName: "Pedro",
          createdAt: new Date(2026, 5, 2),
          status: "aprobado",
          criticality: "high",
          tasksCount: 5,
          balance: null,
          systems: [],
        },
        {
          ...baseRow,
          id: "9",
          code: "PM-2026-009",
          lineName: "Línea 3",
          createdByName: "Ana",
          createdAt: new Date(2026, 5, 3),
          status: "rechazado",
          criticality: "low",
          tasksCount: 2,
          balance: false,
          systems: ["Motor"],
        },
      ],
    });
    vi.spyOn(reportUseCases, "getGeneratedPlans").mockResolvedValue(report);
    const user = userEvent.setup();
    renderWithProviders(<GeneratedPlansPage />, {
      path: "/reports/generated-plans",
    });
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.getByText("No")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
    for (const header of [
      "Plan",
      "Línea",
      "Estado",
      "Criticidad",
      "Creador",
      "Fecha de creación",
      "Total tareas",
      "Equilibrio",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });

  it("MostExecutedTasksPage ordena todas las columnas y cubre celdas sin dato", async () => {
    const baseRow = makeExecutedTasksReport().rows[0]!;
    const report = makeExecutedTasksReport({
      rows: [
        {
          ...baseRow,
          taskId: "100",
          title: "Revisar rodamientos",
          type: "preventive",
          criticality: "high",
          equipmentName: "Bomba",
          lineName: "Línea 1",
          creatorName: "Laura",
          planCodes: ["PM-2026-007"],
          lastExecutedAt: new Date(2026, 5, 1),
          executions: 3,
          fulfilled: 2,
          complianceRate: 66.7,
        },
        {
          ...baseRow,
          taskId: "101",
          title: "Cambiar sello",
          type: "corrective",
          criticality: "low",
          equipmentName: "Motor",
          lineName: "Línea 2",
          creatorName: "Pedro",
          planCodes: [],
          lastExecutedAt: null,
          executions: 1,
          fulfilled: 0,
          complianceRate: null,
        },
      ],
    });
    vi.spyOn(reportUseCases, "getMostExecutedTasks").mockResolvedValue(report);
    const user = userEvent.setup();
    renderWithProviders(<MostExecutedTasksPage />, {
      path: "/reports/most-executed-tasks",
    });
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.getByText("Cambiar sello")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(3);
    for (const header of [
      "ID",
      "Tarea",
      "Ejecuciones",
      "Cumplidas",
      "% cumplimiento",
      "Criticidad",
      "Tipo",
      "Sistema",
      "Línea",
      "Técnico creador",
      "Última ejecución",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });

  it("MostExecutedTasksPage muestra error y reintenta", async () => {
    vi.spyOn(reportUseCases, "getMostExecutedTasks")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makeExecutedTasksReport());
    const user = userEvent.setup();
    renderWithProviders(<MostExecutedTasksPage />, {
      path: "/reports/most-executed-tasks",
    });
    expect(
      await screen.findByText("No fue posible calcular las tareas ejecutadas."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
  });

  it("ValidatedPlansPage filtra por revisor, muestra tabla y exporta por revisor", async () => {
    const base = makeValidatedPlansReport();
    const report = {
      ...base,
      rows: [
        ...base.rows,
        {
          ...base.rows[0]!,
          planId: "8",
          planCode: "PM-2026-008",
          reviewerId: "11",
          reviewerName: "Pedro",
          reviewedAt: new Date(2026, 4, 1),
          observations: "Observación Pedro",
        },
      ],
      summary: { validated: 2, reviewers: 2, latest: base.rows[0]!.reviewedAt },
    };
    vi.spyOn(reportUseCases, "getValidatedPlans").mockResolvedValue(report);
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValue({ blob: new Blob(["pdf"]), filename: "v.pdf" });
    const user = userEvent.setup();
    renderWithProviders(<ValidatedPlansPage />, {
      path: "/reports/validated-plans",
    });
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.getByText("PM-2026-008")).toBeInTheDocument();
    expect(screen.getByText("Todo correcto")).toBeInTheDocument();
    expect(screen.getByText("Observación Pedro")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Cantidad de validaciones por revisor/ }),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Filtrar por revisor"), "Laura Técnica");
    expect(screen.getByText("1 filas")).toBeInTheDocument();
    expect(screen.queryByText("Observación Pedro")).not.toBeInTheDocument();
    expect(screen.getByText("Revisor: Laura Técnica")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    await waitFor(() =>
      expect(exportSpy).toHaveBeenCalledWith({
        kind: "validated-plans",
        params: { id_technician: "10" },
        sortBy: "validation_date",
        order: "desc",
      }),
    );
    await user.selectOptions(screen.getByLabelText("Filtrar por revisor"), "");
    exportSpy.mockClear();
    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    await waitFor(() => expect(exportSpy).toHaveBeenCalledTimes(2));
    expect(exportSpy.mock.calls.map(([request]) => request.params)).toEqual(
      expect.arrayContaining([
        { id_technician: "10" },
        { id_technician: "11" },
      ]),
    );
  });

  it("OperatorPerformancePage muestra resumen, gráficos, tabla y exporta", async () => {
    const spy = vi
      .spyOn(reportUseCases, "getOperatorSeverity")
      .mockResolvedValue(makeOperatorSeverityReport());
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValue({ blob: new Blob(["pdf"]), filename: "o.pdf" });
    const user = userEvent.setup();
    renderWithProviders(<OperatorPerformancePage />, {
      path: "/reports/operator-performance",
    });
    expect(await screen.findAllByText("Carlos Operario")).not.toHaveLength(0);
    expect(spy).toHaveBeenCalledWith({ days: 90 });
    expect(screen.getByText("Cumplimiento global")).toBeInTheDocument();
    expect(screen.getAllByText("50%").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("img", {
        name: /Cumplimiento de intervenciones de criticidad Alta: 50%/,
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    await waitFor(() =>
      expect(exportSpy).toHaveBeenCalledWith({
        kind: "operator-performance",
        params: { id_plan: "7" },
        sortBy: "compliance_rate",
        order: "desc",
      }),
    );
  });

  it("OperatorPerformancePage muestra estado vacío sin filas", async () => {
    const base = makeOperatorSeverityReport();
    vi.spyOn(reportUseCases, "getOperatorSeverity").mockResolvedValue({
      rows: [],
      severityGroups: [],
      summary: { operators: 0, assigned: 0, completed: 0 },
    });
    renderWithProviders(<OperatorPerformancePage />, {
      path: "/reports/operator-performance",
    });
    expect(
      await screen.findByText("Sin intervenciones registradas"),
    ).toBeInTheDocument();
    expect(base.rows.length).toBeGreaterThan(0);
  });

  it("PlanPerformancePage muestra tarjetas, tabla, exporta y cubre vacío", async () => {
    const spy = vi
      .spyOn(reportUseCases, "getPlanPerformance")
      .mockResolvedValue(makePlanPerformanceReport());
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValue({ blob: new Blob(["pdf"]), filename: "p.pdf" });
    const user = userEvent.setup();
    renderWithProviders(<PlanPerformancePage />, {
      path: "/reports/plan-performance",
    });
    expect(await screen.findAllByText("PM-2026-007")).not.toHaveLength(0);
    expect(spy).toHaveBeenCalledWith({ days: 90 });
    expect(screen.getByText("Planes analizados")).toBeInTheDocument();
    expect(screen.getByText("Distribución por tipo")).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: /Desempeño por plan y sistema/ }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    await waitFor(() =>
      expect(exportSpy).toHaveBeenCalledWith({
        kind: "lines-comparison",
        params: {},
        sortBy: "id_plan",
        order: "asc",
      }),
    );
    await user.selectOptions(screen.getByLabelText("Filtrar reporte por línea"), "1");
    await waitFor(() =>
      expect(spy).toHaveBeenLastCalledWith({ days: 90, lineId: "1" }),
    );
  });

  it("PlanPerformancePage muestra vacío sin planes", async () => {
    vi.spyOn(reportUseCases, "getPlanPerformance").mockResolvedValue({
      plans: [],
      rows: [],
      summary: { plans: 0, tasks: 0, systems: 0 },
    });
    renderWithProviders(<PlanPerformancePage />, {
      path: "/reports/plan-performance",
    });
    expect(await screen.findByText("Sin planes con tareas")).toBeInTheDocument();
  });

  it("CriticalityReinspectionsPage muestra líneas, resumen y exporta tres PDFs", async () => {
    const spy = vi
      .spyOn(reportUseCases, "getCriticalityReinspection")
      .mockResolvedValue(makeCriticalityReport());
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValue({ blob: new Blob(["pdf"]), filename: "c.pdf" });
    const user = userEvent.setup();
    renderWithProviders(<CriticalityReinspectionsPage />, {
      path: "/reports/criticality-reinspections",
    });
    expect(
      await screen.findByRole("heading", { level: 3, name: "Línea 1" }),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith({ days: 90 });
    expect(screen.getByText("Líneas analizadas")).toBeInTheDocument();
    expect(screen.getByText("Intervenciones del alcance")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Exportar PDF" }));
    await waitFor(() => expect(exportSpy).toHaveBeenCalledTimes(3));
    expect(exportSpy.mock.calls.map(([request]) => request)).toEqual([
      { kind: "criticality-performance", params: {} },
      { kind: "top-non-compliance", params: {} },
      { kind: "reinspection-vs-shift", params: {} },
    ]);
  });

  it("CriticalityReinspectionsPage muestra vacío sin líneas", async () => {
    vi.spyOn(reportUseCases, "getCriticalityReinspection").mockResolvedValue({
      lines: [],
      summary: { lines: 0, interventions: 0, reinspections: 0 },
    });
    renderWithProviders(<CriticalityReinspectionsPage />, {
      path: "/reports/criticality-reinspections",
    });
    expect(await screen.findByText("Sin líneas para analizar")).toBeInTheDocument();
  });

  it("PlanPerformancePage cubre error con reintento", async () => {
    vi.spyOn(reportUseCases, "getPlanPerformance")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makePlanPerformanceReport());
    const user = userEvent.setup();
    renderWithProviders(<PlanPerformancePage />, {
      path: "/reports/plan-performance",
    });
    expect(
      await screen.findByText("No fue posible calcular el desempeño por plan."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findAllByText("PM-2026-007")).not.toHaveLength(0);
  });

  it("OperatorPerformancePage cubre error con reintento", async () => {
    vi.spyOn(reportUseCases, "getOperatorSeverity")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makeOperatorSeverityReport());
    const user = userEvent.setup();
    renderWithProviders(<OperatorPerformancePage />, {
      path: "/reports/operator-performance",
    });
    expect(
      await screen.findByText(
        "No fue posible calcular el desempeño de los operarios.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findAllByText("Carlos Operario")).not.toHaveLength(0);
  });

  it("ValidatedPlansPage ordena por todas las columnas con varias filas", async () => {
    const base = makeValidatedPlansReport();
    const report = {
      ...base,
      rows: [
        base.rows[0]!,
        {
          ...base.rows[0]!,
          planId: "8",
          planCode: "PM-2026-008",
          reviewerId: "11",
          reviewerName: "Pedro",
          lineName: "Línea 2",
          planCreatedByName: "Pedro",
          planCriticality: "high" as const,
          planStatus: "aprobado" as const,
          reviewedAt: new Date(2026, 4, 1),
        },
      ],
    };
    vi.spyOn(reportUseCases, "getValidatedPlans").mockResolvedValue(report);
    const user = userEvent.setup();
    renderWithProviders(<ValidatedPlansPage />, {
      path: "/reports/validated-plans",
    });
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    for (const header of [
      "Plan",
      "Línea",
      "Creador del plan",
      "Criticidad",
      "Revisor",
      "Fecha de validación",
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

  it("OperatorPerformancePage ordena todas las columnas y cubre tareas cumplidas sin dato", async () => {
    const base = makeOperatorSeverityReport();
    const baseRow = base.rows[0]!;
    const report = {
      ...base,
      rows: [
        {
          ...baseRow,
          planId: "7",
          planCode: "PM-2026-007",
          operatorId: "20",
          operatorName: "Carlos Operario",
          criticality: "high" as const,
          compliance: 50,
          taskCompliance: 50,
        },
        {
          ...baseRow,
          planId: "8",
          planCode: "PM-2026-008",
          operatorId: "21",
          operatorName: "Diana Operaria",
          criticality: "low" as const,
          compliance: 80,
          taskCompliance: null,
        },
      ],
    };
    vi.spyOn(reportUseCases, "getOperatorSeverity").mockResolvedValue(report);
    const user = userEvent.setup();
    renderWithProviders(<OperatorPerformancePage />, {
      path: "/reports/operator-performance",
    });
    expect(await screen.findAllByText("Carlos Operario")).not.toHaveLength(0);
    expect(screen.getByText("Diana Operaria")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
    for (const header of [
      "Plan",
      "Operario",
      "Criticidad",
      "Intervenciones",
      "Cumplidas",
      "Cumplimiento",
      "Tareas cumplidas",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });

  it("PlanPerformancePage ordena todas las columnas y cubre filas sin criticidad", async () => {
    const base = makePlanPerformanceReport();
    const basePlan = base.plans[0]!;
    const baseRow = base.rows[0]!;
    const report = {
      ...base,
      plans: [
        basePlan,
        {
          ...basePlan,
          id: "8",
          code: "PM-2026-008",
          lineName: "Línea 2",
          systems: [
            { name: "Motor", counts: { high: 1, medium: 0, low: 2 } },
          ],
          systemShare: [{ name: "Motor", value: 3 }],
        },
      ],
      rows: [
        {
          ...baseRow,
          planId: "7",
          planCode: "PM-2026-007",
          lineName: "Línea 1",
          systemName: "Bomba",
          tasks: 3,
          counts: { high: 1, medium: 1, low: 1 },
        },
        {
          ...baseRow,
          planId: "8",
          planCode: "PM-2026-008",
          lineName: "Línea 2",
          systemName: "Motor",
          tasks: 1,
          counts: null,
        },
      ],
    };
    vi.spyOn(reportUseCases, "getPlanPerformance").mockResolvedValue(report);
    const user = userEvent.setup();
    renderWithProviders(<PlanPerformancePage />, {
      path: "/reports/plan-performance",
    });
    expect(await screen.findAllByText("PM-2026-007")).not.toHaveLength(0);
    expect(screen.getAllByText("PM-2026-008").length).toBeGreaterThan(0);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(3);
    for (const header of [
      "Línea",
      "Sistema",
      "Tareas",
      "Alta",
      "Media",
      "Baja",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
    await user.click(screen.getByRole("button", { name: "Ordenar por Plan" }));
    expect(
      screen.getByRole("columnheader", { name: "Plan" }),
    ).toHaveAttribute("aria-sort", "ascending");
  });

  it("ValidatedPlansPage cubre error con reintento", async () => {
    vi.spyOn(reportUseCases, "getValidatedPlans")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makeValidatedPlansReport());
    const user = userEvent.setup();
    renderWithProviders(<ValidatedPlansPage />, {
      path: "/reports/validated-plans",
    });
    expect(
      await screen.findByText("No fue posible recuperar los planes validados."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
  });

  it("CriticalityReinspectionsPage cubre error con reintento", async () => {
    vi.spyOn(reportUseCases, "getCriticalityReinspection")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makeCriticalityReport());
    const user = userEvent.setup();
    renderWithProviders(<CriticalityReinspectionsPage />, {
      path: "/reports/criticality-reinspections",
    });
    expect(
      await screen.findByText(
        "No fue posible calcular el reporte de reinspecciones.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByRole("heading", { level: 3, name: "Línea 1" }),
    ).toBeInTheDocument();
  });
});
