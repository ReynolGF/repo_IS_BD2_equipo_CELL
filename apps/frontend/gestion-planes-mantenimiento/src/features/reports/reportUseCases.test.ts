import { describe, expect, it, vi } from "vitest";
import { createReportUseCases } from "./application/reportUseCases";
import { ValidationError } from "#/shared/errors/ValidationError";
import {
  makeCriticalityReport,
  makeExecutedTasksReport,
  makeGeneratedPlansReport,
  makeOperatorSeverityReport,
  makePlanPerformanceReport,
  makeValidatedPlansReport,
} from "#/test/factories";

function fakeRepository() {
  return {
    getGeneratedPlans: vi.fn(async () => makeGeneratedPlansReport()),
    getMostExecutedTasks: vi.fn(async () => makeExecutedTasksReport()),
    getValidatedPlans: vi.fn(async () => makeValidatedPlansReport()),
    getOperatorSeverity: vi.fn(async () => makeOperatorSeverityReport()),
    getPlanPerformance: vi.fn(async () => makePlanPerformanceReport()),
    getCriticalityReinspection: vi.fn(async () => makeCriticalityReport()),
    getReportPdf: vi.fn(async () => ({
      blob: new Blob(["pdf"]),
      filename: "reporte.pdf",
    })),
  };
}

describe("createReportUseCases", () => {
  it("valida el filtro y delega cada reporte en el repositorio", async () => {
    const repo = fakeRepository();
    const useCases = createReportUseCases(repo);
    const filter = { days: 30 as const, lineId: "1" };

    await expect(useCases.getGeneratedPlans(filter)).resolves.toEqual(
      makeGeneratedPlansReport(),
    );
    await expect(useCases.getMostExecutedTasks(filter)).resolves.toEqual(
      makeExecutedTasksReport(),
    );
    await expect(useCases.getValidatedPlans(filter)).resolves.toEqual(
      makeValidatedPlansReport(),
    );
    await expect(useCases.getOperatorSeverity(filter)).resolves.toEqual(
      makeOperatorSeverityReport(),
    );
    await expect(useCases.getPlanPerformance(filter)).resolves.toEqual(
      makePlanPerformanceReport(),
    );
    await expect(useCases.getCriticalityReinspection(filter)).resolves.toEqual(
      makeCriticalityReport(),
    );

    expect(repo.getGeneratedPlans).toHaveBeenCalledWith(filter);
    expect(repo.getMostExecutedTasks).toHaveBeenCalledWith(filter);
    expect(repo.getValidatedPlans).toHaveBeenCalledWith(filter);
    expect(repo.getOperatorSeverity).toHaveBeenCalledWith(filter);
    expect(repo.getPlanPerformance).toHaveBeenCalledWith(filter);
    expect(repo.getCriticalityReinspection).toHaveBeenCalledWith(filter);
  });

  it("rechaza filtros inválidos sin invocar al repositorio", async () => {
    const repo = fakeRepository();
    const useCases = createReportUseCases(repo);
    const invalidFilters = [
      { days: 45 },
      { days: 30, lineId: "0" },
      { days: 30, lineId: "abc" },
      { days: 30, extra: true },
      { lineId: "1" },
    ];
    const methods = [
      "getGeneratedPlans",
      "getMostExecutedTasks",
      "getValidatedPlans",
      "getOperatorSeverity",
      "getPlanPerformance",
      "getCriticalityReinspection",
    ] as const;
    for (const method of methods) {
      for (const filter of invalidFilters) {
        expect(() => useCases[method](filter as never)).toThrow(ValidationError);
      }
    }
    for (const method of methods) {
      expect(repo[method]).not.toHaveBeenCalled();
    }
  });

  it("exporta PDF delegando las opciones sin validación de filtro", async () => {
    const repo = fakeRepository();
    const useCases = createReportUseCases(repo);
    const options = {
      kind: "line-plans" as const,
      params: { id_line: "1" },
      sortBy: "id_plan",
      order: "asc" as const,
    };
    const file = await useCases.exportReportPdf(options);
    expect(repo.getReportPdf).toHaveBeenCalledWith(options);
    expect(file.filename).toBe("reporte.pdf");
  });
});
