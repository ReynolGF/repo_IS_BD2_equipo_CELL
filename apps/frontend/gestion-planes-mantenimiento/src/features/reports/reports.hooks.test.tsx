import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, waitFor } from "@testing-library/react";
import { useReportContext } from "./presentation/hooks/useReportContext";
import { useReportFilters } from "./presentation/hooks/useReportFilters";
import { useReportPdfExport } from "./presentation/hooks/useReportPdfExport";
import {
  useReportPage,
  type ReportPageConfig,
} from "./presentation/hooks/useReportPage";
import {
  useCriticalityReinspectionReport,
  useGeneratedPlansReport,
  useMostExecutedTasksReport,
  useOperatorSeverityReport,
  usePlanPerformanceReport,
  useValidatedPlansReport,
} from "./presentation/hooks/reportHooks";
import { reportUseCases } from "./composition";
import { lineUseCases } from "#/features/lines/composition";
import { renderHookWithQuery } from "#/test/render";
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

const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
  URL.createObjectURL = vi.fn(() => "blob:reporte");
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
  vi.useRealTimers();
});

describe("useReportContext", () => {
  it("construye el filtro con días y línea opcional según la sesión", () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const withLine = renderHookWithQuery(() => useReportContext("1", 30));
    expect(withLine.result.current.filter).toEqual({ days: 30, lineId: "1" });
    expect(withLine.result.current.enabled).toBe(true);
    const withoutLine = renderHookWithQuery(() => useReportContext("", 90));
    expect(withoutLine.result.current.filter).toEqual({ days: 90 });
    expect("lineId" in withoutLine.result.current.filter).toBe(false);

    useSessionStore.setState({ session: null });
    const disabled = renderHookWithQuery(() => useReportContext("1", 30));
    expect(disabled.result.current.enabled).toBe(false);
  });

  it("acota el filtro con lineIds para técnico y operario, no para admin ni jefe", () => {
    useSessionStore.setState({
      session: makeSession({
        user: userForRole("technician", { lineIds: ["1"] }),
      }),
    });
    const technician = renderHookWithQuery(() => useReportContext("", 30));
    expect(technician.result.current.filter).toEqual({
      days: 30,
      lineIds: ["1"],
    });

    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator", { lineIds: ["2"] }) }),
    });
    const operator = renderHookWithQuery(() => useReportContext("", 30));
    expect(operator.result.current.filter).toEqual({
      days: 30,
      lineIds: ["2"],
    });

    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss", { lineIds: ["1", "2"] }) }),
    });
    const boss = renderHookWithQuery(() => useReportContext("", 30));
    expect(boss.result.current.filter).toEqual({ days: 30 });
  });
});

describe("useReportFilters", () => {
  beforeEach(() => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1", name: "Línea 1" }),
      makeLine({ id: "2", name: "Línea 2" }),
    ]);
  });

  it("limita las líneas disponibles al alcance de técnico u operario", async () => {
    useSessionStore.setState({
      session: makeSession({
        user: userForRole("technician", { lineIds: ["2"] }),
      }),
    });
    const { result } = renderHookWithQuery(() => useReportFilters());
    await waitFor(() =>
      expect(result.current.lineOptions).toEqual([["2", "Línea 2"]]),
    );
    act(() => result.current.update({ lineId: "1" }));
    expect(result.current.lineId).toBe("");
    act(() => result.current.update({ lineId: "2" }));
    expect(result.current.lineId).toBe("2");
    useSessionStore.setState({ session: null });
  });

  it("inicia con valores por defecto y carga las opciones de línea", async () => {
    const { result } = renderHookWithQuery(() => useReportFilters());
    expect(result.current.lineId).toBe("");
    expect(result.current.days).toBe(90);
    expect(result.current.lineOptions).toEqual([]);
    await waitFor(() =>
      expect(result.current.lineOptions).toEqual([
        ["1", "Línea 1"],
        ["2", "Línea 2"],
      ]),
    );
  });

  it("acepta solo parches válidos y líneas existentes", async () => {
    const { result } = renderHookWithQuery(() => useReportFilters());
    await waitFor(() => expect(result.current.lineOptions).toHaveLength(2));
    act(() => result.current.update({ days: 30 }));
    expect(result.current.days).toBe(30);
    act(() => result.current.update({ days: 365 }));
    expect(result.current.days).toBe(365);
    act(() => result.current.update({ days: 45 as never }));
    expect(result.current.days).toBe(365);
    act(() => result.current.update({ lineId: "inexistente" }));
    expect(result.current.lineId).toBe("");
    act(() => result.current.update({ lineId: "2" }));
    expect(result.current.lineId).toBe("2");
    act(() => result.current.update({ lineId: "2", extra: true } as never));
    expect(result.current.lineId).toBe("2");
    act(() => result.current.update({ lineId: "", days: 90 }));
    expect(result.current.lineId).toBe("");
    expect(result.current.days).toBe(90);
    act(() => result.current.update({ lineId: "1" }));
    expect(result.current.lineId).toBe("1");
  });
});

describe("useReportPdfExport", () => {
  const file = (filename = "reporte.pdf") => ({
    blob: new Blob(["pdf"]),
    filename,
  });

  it("avisa cuando no hay peticiones que exportar", async () => {
    const exportSpy = vi.spyOn(reportUseCases, "exportReportPdf");
    const { result } = renderHookWithQuery(() => useReportPdfExport());
    await act(async () => {
      await result.current.exportPdfs([]);
    });
    expect(exportSpy).not.toHaveBeenCalled();
    expect(result.current.isExporting).toBe(false);
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      tone: "info",
      title: "Sin datos para exportar",
    });
  });

  it("descarga un PDF, muestra toast de éxito y libera la URL", async () => {
    vi.useFakeTimers();
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValue(file("plan.pdf"));
    const clicked: Array<{ download: string; href: string }> = [];
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        clicked.push({ download: this.download, href: this.href });
      });
    const { result } = renderHookWithQuery(() => useReportPdfExport());
    await act(async () => {
      await result.current.exportPdfs([
        { kind: "line-plans", params: { id_line: "1" } },
      ]);
    });
    expect(exportSpy).toHaveBeenCalledWith({
      kind: "line-plans",
      params: { id_line: "1" },
    });
    expect(result.current.isExporting).toBe(false);
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      tone: "success",
      title: "PDF exportado",
      description: "Se descargó plan.pdf.",
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(clicked).toEqual([{ download: "plan.pdf", href: "blob:reporte" }]);
    expect(document.querySelector("a[download]")).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:reporte");
    clickSpy.mockRestore();
  });

  it("descarga varios PDFs escalonados y resume el total", async () => {
    vi.useFakeTimers();
    vi.spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValueOnce(file("uno.pdf"))
      .mockResolvedValueOnce(file("dos.pdf"));
    const clicked: string[] = [];
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        clicked.push(this.download);
      });
    const { result } = renderHookWithQuery(() => useReportPdfExport());
    await act(async () => {
      await result.current.exportPdfs([
        { kind: "line-plans", params: { id_line: "1" } },
        { kind: "line-plans", params: { id_line: "2" } },
      ]);
    });
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      title: "2 PDFs exportados",
      description: "Se descargaron los PDFs generados por el backend.",
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(clicked).toEqual(["uno.pdf", "dos.pdf"]);
    clickSpy.mockRestore();
  });

  it("muestra el estado de exportación y evita ejecuciones concurrentes", async () => {
    vi.useFakeTimers();
    let resolveFirst!: (value: ReturnType<typeof file>) => void;
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockResolvedValueOnce(file());
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const { result } = renderHookWithQuery(() => useReportPdfExport());
    let firstPromise!: Promise<void>;
    act(() => {
      firstPromise = result.current.exportPdfs([
        { kind: "line-plans", params: { id_line: "1" } },
      ]);
    });
    expect(result.current.isExporting).toBe(true);
    await act(async () => {
      await result.current.exportPdfs([
        { kind: "line-plans", params: { id_line: "2" } },
      ]);
    });
    expect(exportSpy).toHaveBeenCalledTimes(1);
    await act(async () => {
      resolveFirst(file());
      await firstPromise;
    });
    expect(result.current.isExporting).toBe(false);

    await act(async () => {
      await result.current.exportPdfs([
        { kind: "line-plans", params: { id_line: "3" } },
      ]);
    });
    expect(exportSpy).toHaveBeenCalledTimes(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
  });

  it("muestra error de exportación y permite reintentar", async () => {
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockRejectedValueOnce(new AppError("X", "Backend caído"))
      .mockResolvedValueOnce(file("ok.pdf"));
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const { result } = renderHookWithQuery(() => useReportPdfExport());
    await act(async () => {
      await result.current.exportPdfs([
        { kind: "line-plans", params: { id_line: "1" } },
      ]);
    });
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      tone: "error",
      title: "No se pudo exportar el PDF",
      description: "Backend caído",
    });
    expect(result.current.isExporting).toBe(false);
    expect(URL.createObjectURL).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.exportPdfs([
        { kind: "line-plans", params: { id_line: "1" } },
      ]);
    });
    expect(exportSpy).toHaveBeenCalledTimes(2);
    expect(useToastStore.getState().toasts.at(-1)?.title).toBe("PDF exportado");
  });
});

describe("useReportPage", () => {
  const report = makeGeneratedPlansReport();

  function makeConfig(
    overrides: Partial<ReportPageConfig<"generated-plans", ReturnType<typeof makeGeneratedPlansReport>>> = {},
  ): ReportPageConfig<"generated-plans", ReturnType<typeof makeGeneratedPlansReport>> {
    return {
      kind: "generated-plans",
      useReport: () =>
        ({
          isPending: false,
          isError: false,
          isFetching: false,
          refetch: vi.fn(),
          data: report,
        }) as unknown as UseQueryResult<ReturnType<typeof makeGeneratedPlansReport>>,
      initialSort: { key: "createdAt", direction: "desc" },
      buildPdfContext: ({ lineId, lineIds, sort }) => ({
        lineId,
        lineIds,
        sort,
      }),
      ...overrides,
    };
  }

  it("expone filtros, consulta, orden y deshabilitado por defecto", async () => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1", name: "Línea 1" }),
      makeLine({ id: "2", name: "Línea 2" }),
    ]);
    const useReport = vi.fn(() => ({
      isPending: true,
      isError: false,
      data: undefined,
    }));
    const { result, rerender } = renderHookWithQuery(() =>
      useReportPage(makeConfig({ useReport: useReport as never })),
    );
    await waitFor(() =>
      expect(result.current.filters.lineOptions).toHaveLength(2),
    );
    expect(useReport).toHaveBeenLastCalledWith("", 90);
    expect(result.current.tableSort).toEqual({
      key: "createdAt",
      direction: "desc",
    });
    expect(result.current.exportDisabled).toBe(true);
    expect(result.current.isExporting).toBe(false);
    act(() =>
      result.current.setTableSort({ key: "code", direction: "asc" }),
    );
    expect(result.current.tableSort).toEqual({ key: "code", direction: "asc" });
    rerender();
  });

  it("exporta según la estrategia, alcance de líneas y orden actual", async () => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1", name: "Línea 1" }),
      makeLine({ id: "2", name: "Línea 2" }),
    ]);
    const exportSpy = vi
      .spyOn(reportUseCases, "exportReportPdf")
      .mockResolvedValue({ blob: new Blob(["pdf"]), filename: "r.pdf" });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const { result } = renderHookWithQuery(() =>
      useReportPage(makeConfig()),
    );
    await waitFor(() =>
      expect(result.current.filters.lineOptions).toHaveLength(2),
    );
    expect(result.current.exportDisabled).toBe(false);
    act(() =>
      result.current.setTableSort({ key: "code", direction: "asc" }),
    );
    act(() => {
      result.current.handleExportPdf();
    });
    await waitFor(() => expect(exportSpy).toHaveBeenCalledTimes(2));
    expect(exportSpy).toHaveBeenNthCalledWith(1, {
      kind: "line-plans",
      params: { id_line: "1" },
      sortBy: "id_plan",
      order: "asc",
    });
    expect(exportSpy).toHaveBeenNthCalledWith(2, {
      kind: "line-plans",
      params: { id_line: "2" },
      sortBy: "id_plan",
      order: "asc",
    });

    act(() => result.current.filters.update({ lineId: "2" }));
    await waitFor(() => expect(result.current.filters.lineId).toBe("2"));
    act(() => {
      result.current.handleExportPdf();
    });
    await waitFor(() => expect(exportSpy).toHaveBeenCalledTimes(3));
    expect(exportSpy).toHaveBeenLastCalledWith({
      kind: "line-plans",
      params: { id_line: "2" },
      sortBy: "id_plan",
      order: "asc",
    });
  });

  it("permite personalizar exportDisabled con el estado recibido", async () => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1", name: "Línea 1" }),
    ]);
    const exportDisabled = vi.fn(
      ({ lineCount }: { isPending: boolean; lineId: string; lineCount: number }) =>
        lineCount === 0,
    );
    const { result } = renderHookWithQuery(() =>
      useReportPage(makeConfig({ exportDisabled })),
    );
    await waitFor(() =>
      expect(result.current.filters.lineOptions).toHaveLength(1),
    );
    expect(exportDisabled).toHaveBeenLastCalledWith({
      isPending: false,
      lineId: "",
      lineCount: 1,
    });
    expect(result.current.exportDisabled).toBe(false);
  });

  it("sin líneas ni filtro la exportación no llama al backend y avisa", async () => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([]);
    const exportSpy = vi.spyOn(reportUseCases, "exportReportPdf");
    const { result } = renderHookWithQuery(() =>
      useReportPage(
        makeConfig({
          exportDisabled: () => false,
        }),
      ),
    );
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      result.current.handleExportPdf();
    });
    await waitFor(() =>
      expect(useToastStore.getState().toasts[0]?.title).toBe(
        "Sin datos para exportar",
      ),
    );
    expect(exportSpy).not.toHaveBeenCalled();
  });
});

describe("reportHooks", () => {
  beforeEach(() => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
  });

  it("cada hook consulta su reporte con el mismo filtro", async () => {
    const spies = {
      generated: vi
        .spyOn(reportUseCases, "getGeneratedPlans")
        .mockResolvedValue(makeGeneratedPlansReport()),
      executed: vi
        .spyOn(reportUseCases, "getMostExecutedTasks")
        .mockResolvedValue(makeExecutedTasksReport()),
      validated: vi
        .spyOn(reportUseCases, "getValidatedPlans")
        .mockResolvedValue(makeValidatedPlansReport()),
      operator: vi
        .spyOn(reportUseCases, "getOperatorSeverity")
        .mockResolvedValue(makeOperatorSeverityReport()),
      performance: vi
        .spyOn(reportUseCases, "getPlanPerformance")
        .mockResolvedValue(makePlanPerformanceReport()),
      criticality: vi
        .spyOn(reportUseCases, "getCriticalityReinspection")
        .mockResolvedValue(makeCriticalityReport()),
    };
    const filter = { days: 30 as const, lineId: "1" };
    const generated = renderHookWithQuery(() =>
      useGeneratedPlansReport("1", 30),
    );
    await waitFor(() => expect(generated.result.current.isSuccess).toBe(true));
    expect(spies.generated).toHaveBeenCalledWith(filter);
    generated.unmount();

    const executed = renderHookWithQuery(() =>
      useMostExecutedTasksReport("1", 30),
    );
    await waitFor(() => expect(executed.result.current.isSuccess).toBe(true));
    expect(spies.executed).toHaveBeenCalledWith(filter);
    executed.unmount();

    const validated = renderHookWithQuery(() =>
      useValidatedPlansReport("1", 30),
    );
    await waitFor(() => expect(validated.result.current.isSuccess).toBe(true));
    expect(spies.validated).toHaveBeenCalledWith(filter);
    validated.unmount();

    const operator = renderHookWithQuery(() =>
      useOperatorSeverityReport("1", 30),
    );
    await waitFor(() => expect(operator.result.current.isSuccess).toBe(true));
    expect(spies.operator).toHaveBeenCalledWith(filter);
    operator.unmount();

    const performance = renderHookWithQuery(() =>
      usePlanPerformanceReport("1", 30),
    );
    await waitFor(() => expect(performance.result.current.isSuccess).toBe(true));
    expect(spies.performance).toHaveBeenCalledWith(filter);
    performance.unmount();

    const criticality = renderHookWithQuery(() =>
      useCriticalityReinspectionReport("1", 30),
    );
    await waitFor(() => expect(criticality.result.current.isSuccess).toBe(true));
    expect(spies.criticality).toHaveBeenCalledWith(filter);
    criticality.unmount();
  });

  it("se deshabilitan sin usuario", () => {
    useSessionStore.setState({ session: null });
    const spy = vi.spyOn(reportUseCases, "getGeneratedPlans");
    const { result } = renderHookWithQuery(() =>
      useGeneratedPlansReport("", 90),
    );
    expect(result.current.fetchStatus).toBe("idle");
    expect(spy).not.toHaveBeenCalled();
  });
});
