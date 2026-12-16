/**
 * Fachada `ReportService` que implementa `ReportRepository`: delega la exportación PDF en `ReportGateway` y cada reporte en su módulo de cálculo.
 */

import type { HttpClient } from "#/shared/http/httpClient";
import type { ReportPdfFile, ReportPdfOptions } from "../../domain/entities/reportPdf";
import type {
  CriticalityReinspectionReport,
  ExecutedTaskReport,
  GeneratedPlanReport,
  OperatorSeverityReport,
  PlanPerformanceReport,
  ReportFilter,
  ValidatedPlanReport,
} from "../../domain/entities/reports";
import type { ReportRepository } from "../../domain/repositories/ReportRepository";
import {
  getCriticalityReinspectionReport,
} from "../reports/criticalityReinspectionReport";
import { getMostExecutedTasksReport } from "../reports/executedTasksReport";
import { getGeneratedPlansReport } from "../reports/generatedPlansReport";
import { getOperatorSeverityReport } from "../reports/operatorSeverityReport";
import { getPlanPerformanceReport } from "../reports/planPerformanceReport";
import { getValidatedPlansReport } from "../reports/validatedPlansReport";
import { ReportGateway } from "./ReportGateway";

/**
 * Fachada de reportes: cada reporte se construye en su propio módulo a partir
 * de los datos que provee `ReportGateway`.
 */
export class ReportService implements ReportRepository {
  private readonly gateway: ReportGateway;

  constructor(http: HttpClient) {
    this.gateway = new ReportGateway(http);
  }

  getReportPdf(options: ReportPdfOptions): Promise<ReportPdfFile> {
    return this.gateway.getReportPdf(options);
  }

  getGeneratedPlans(filter: ReportFilter): Promise<GeneratedPlanReport> {
    return getGeneratedPlansReport(this.gateway, filter);
  }

  getMostExecutedTasks(filter: ReportFilter): Promise<ExecutedTaskReport> {
    return getMostExecutedTasksReport(this.gateway, filter);
  }

  getValidatedPlans(filter: ReportFilter): Promise<ValidatedPlanReport> {
    return getValidatedPlansReport(this.gateway, filter);
  }

  getOperatorSeverity(filter: ReportFilter): Promise<OperatorSeverityReport> {
    return getOperatorSeverityReport(this.gateway, filter);
  }

  getPlanPerformance(filter: ReportFilter): Promise<PlanPerformanceReport> {
    return getPlanPerformanceReport(this.gateway, filter);
  }

  getCriticalityReinspection(
    filter: ReportFilter,
  ): Promise<CriticalityReinspectionReport> {
    return getCriticalityReinspectionReport(this.gateway, filter);
  }
}
