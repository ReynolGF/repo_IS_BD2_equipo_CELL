/**
 * Gateway HTTP de reportes: consulta `/reports/*` (JSON y PDF), pagina recursos auxiliares y resuelve líneas, planes, intervenciones, asignaciones, operarios, turnos, reinspecciones y técnicos.
 */

import type { z } from "zod";
import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import { pageSchema } from "#/shared/validations/api.schemas";
import type {
  ReportPdfFile,
  ReportPdfKind,
  ReportPdfOptions,
} from "../../domain/entities/reportPdf";
import type {
  BackendReport,
  BackendReportKind,
  BackendReportQuery,
  LineOperatorAPI,
  ReportAssignmentAPI,
  ReportInterventionAPI,
  ReportPlanDetailAPI,
  ReportPlanSummaryAPI,
  ReportReinspectionAPI,
} from "../mappers/ReportAPI";
import {
  backendReportSchema,
  lineOperatorListSchema,
  reportAssignmentListSchema,
  reportInterventionListSchema,
  reportLinePageSchema,
  reportOperatorLinePlansSchema,
  reportOperatorShiftSchema,
  reportPlanDetailSchema,
  reportPlanSummarySchema,
  reportReinspectionSchema,
} from "../schemas/reportApi.schema";
import {
  asString,
  mapShiftKey,
  toPlanInfo,
  type LineOption,
  type LoadedPlan,
  type PlanInfo,
  type ShiftKey,
} from "../reports/reportUtils";

const REPORT_PDF_SLUGS: Record<ReportPdfKind, string> = {
  "line-plans": "planes-de-linea",
  "top-tasks": "tareas-mas-ejecutadas",
  "validated-plans": "planes-validados",
  "operator-performance": "desempeno-operarios",
  "lines-comparison": "comparacion-de-lineas",
  "criticality-performance": "criticidad-y-cumplimiento",
  "top-non-compliance": "mayor-incumplimiento",
  "reinspection-vs-shift": "reinspecciones-vs-turno",
};

function backendReportParams(query: BackendReportQuery): URLSearchParams {
  const params = new URLSearchParams({ format: "json" });
  if (query.id_line) params.set("id_line", query.id_line);
  if (query.id_plan) params.set("id_plan", query.id_plan);
  if (query.id_technician) params.set("id_technician", query.id_technician);
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.only_final !== undefined) {
    params.set("only_final", String(query.only_final));
  }
  if (query.sort_by) {
    params.set("sort_by", query.sort_by);
    params.set("order", query.order ?? "asc");
  }
  return params;
}

function backendPdfParams(options: ReportPdfOptions): URLSearchParams {
  const params = new URLSearchParams({ format: "pdf" });
  for (const [key, value] of Object.entries(options.params ?? {})) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  if (options.sortBy) {
    params.set("sort_by", options.sortBy);
    params.set("order", options.order ?? "asc");
  }
  return params;
}

/**
 * Usa el nombre indicado en `Content-Disposition` cuando el navegador puede
 * leerlo; si CORS lo oculta, conserva el nombre determinista del backend.
 */
function pdfFilename(header: unknown, fallback: string): string {
  if (typeof header !== "string") return fallback;
  const match = /filename\s*=\s*"?([^";]+)"?/i.exec(header);
  if (!match) return fallback;
  try {
    const decoded = decodeURIComponent(match[1].trim());
    return decoded.toLowerCase().endsWith(".pdf") ? decoded : `${decoded}.pdf`;
  } catch {
    return fallback;
  }
}

interface OperatorShiftRow {
  id_operator: number | null;
  shift: string | null;
}

/** Acceso HTTP a `/reports/*` y a los recursos que enriquecen los reportes. */
export class ReportGateway extends BaseHttpService {
  constructor(http: HttpClient) {
    super(http);
  }

  async getReportPdf(options: ReportPdfOptions): Promise<ReportPdfFile> {
    const { data, headers } = await this.getBlob(
      `/reports/${options.kind}?${backendPdfParams(options).toString()}`,
    );
    const fallback = `reporte-${REPORT_PDF_SLUGS[options.kind]}.pdf`;
    return {
      blob: data,
      filename: pdfFilename(headers["content-disposition"], fallback),
    };
  }

  async fetchReport(
    kind: BackendReportKind,
    query: BackendReportQuery,
  ): Promise<BackendReport> {
    return this.getValidated(
      `/reports/${kind}?${backendReportParams(query).toString()}`,
      backendReportSchema,
    );
  }

  private async getAllPages<T>(
    path: string,
    itemSchema: z.ZodType<T>,
    limit = 200,
  ): Promise<T[]> {
    const items: T[] = [];
    let offset = 0;
    for (let page = 0; page < 50; page += 1) {
      const separator = path.includes("?") ? "&" : "?";
      const parsed = await this.getValidated(
        `${path}${separator}limit=${limit}&offset=${offset}`,
        pageSchema(itemSchema),
      );
      items.push(...parsed.items);
      if (parsed.items.length === 0) break;
      offset += parsed.items.length;
      if (offset >= parsed.total) break;
    }
    return items;
  }

  async loadLines(): Promise<LineOption[]> {
    const page = await this.getValidated("/lines?limit=200", reportLinePageSchema);
    return page.items.map((item) => ({
      id: String(item.id_line),
      name: item.name,
    }));
  }

  /**
   * Resuelve las líneas visibles para el reporte.
   *
   * @param lineId - Línea seleccionada (opcional).
   * @param allowedLineIds - Líneas permitidas para el rol (técnico/operario). Si se indica, se
   * filtra el listado a esas líneas para no pedir reportes de líneas ajenas (el backend
   * respondería 403). Si la línea pedida no está permitida, devuelve `[]`.
   */
  async resolveLines(
    lineId: string | undefined,
    allowedLineIds?: string[],
  ): Promise<LineOption[]> {
    let lines = await this.loadLines();
    if (allowedLineIds) {
      const allowed = new Set(allowedLineIds);
      lines = lines.filter((line) => allowed.has(line.id));
    }
    if (!lineId) return lines;
    const selected = lines.filter((line) => line.id === lineId);
    if (selected.length > 0) return selected;
    return allowedLineIds ? [] : [{ id: lineId, name: lineId }];
  }

  toLoadedPlan(
    api: ReportPlanSummaryAPI,
    lineNameById?: Map<string, string>,
  ): LoadedPlan {
    const info = toPlanInfo(api);
    return {
      id: info.id,
      lineId: info.lineId,
      lineName: lineNameById?.get(info.lineId) ?? info.lineName,
      createdAt: info.createdAt,
      createdByName: info.createdByName,
      status: asString(api.status).toLowerCase(),
      code: info.code,
    };
  }

  async loadAllPlanSummaries(): Promise<ReportPlanSummaryAPI[]> {
    return this.getAllPages<ReportPlanSummaryAPI>(
      "/plans",
      reportPlanSummarySchema,
    );
  }

  /**
   * Planes asignados al operario autenticado (`GET /operators/me/plans`).
   *
   * El operario no tiene acceso a `GET /plans`; este endpoint devuelve sus planes agrupados
   * por línea y permite calcular reportes con los planes que el backend le deja consultar.
   */
  async loadOperatorPlanSummaries(): Promise<ReportPlanSummaryAPI[]> {
    const groups = await this.getValidated(
      "/operators/me/plans",
      reportOperatorLinePlansSchema,
    );
    const unique = new Map<string, ReportPlanSummaryAPI>();
    for (const group of groups) {
      for (const entry of group.plans) {
        unique.set(String(entry.plan.id_plan), entry.plan);
      }
    }
    return [...unique.values()];
  }

  async loadPlanInfoMap(): Promise<Map<string, PlanInfo>> {
    const map = new Map<string, PlanInfo>();
    try {
      const summaries = await this.loadAllPlanSummaries();
      for (const summary of summaries) {
        const info = toPlanInfo(summary);
        map.set(info.id, info);
      }
    } catch {
      // Sin acceso al listado de planes no se enriquece el reporte.
    }
    return map;
  }

  async loadPlanDetails(
    planIds: string[],
  ): Promise<Map<string, ReportPlanDetailAPI>> {
    const map = new Map<string, ReportPlanDetailAPI>();
    await Promise.all(
      planIds.map(async (id) => {
        try {
          map.set(
            id,
            await this.getValidated(
              `/plans/${id}`,
              reportPlanDetailSchema,
            ),
          );
        } catch {
          // Sin acceso al detalle del plan: se omite el enriquecimiento.
        }
      }),
    );
    return map;
  }

  async loadPlanInterventions(
    planIds: string[],
  ): Promise<Map<string, ReportInterventionAPI[]>> {
    const map = new Map<string, ReportInterventionAPI[]>();
    await Promise.all(
      planIds.map(async (id) => {
        try {
          map.set(
            id,
            await this.getValidated(
              `/plans/${id}/interventions`,
              reportInterventionListSchema,
            ),
          );
        } catch {
          // Sin acceso a intervenciones del plan: se omite.
        }
      }),
    );
    return map;
  }

  async loadPlanAssignments(planId: string): Promise<ReportAssignmentAPI[]> {
    try {
      return await this.getValidated(
        `/plans/${planId}/assignments`,
        reportAssignmentListSchema,
      );
    } catch {
      return [];
    }
  }

  async loadLineOperators(lineId: string): Promise<LineOperatorAPI[]> {
    try {
      return await this.getValidated(
        `/lines/${lineId}/operators`,
        lineOperatorListSchema,
      );
    } catch {
      return [];
    }
  }

  /** Turno de cada operario según ``GET /users?occupation=operator`` (solo admin). */
  async loadOperatorShifts(): Promise<Map<string, ShiftKey>> {
    const map = new Map<string, ShiftKey>();
    try {
      const users = await this.getAllPages<OperatorShiftRow>(
        "/users?occupation=operator",
        reportOperatorShiftSchema,
      );
      for (const user of users) {
        if (user.id_operator == null) continue;
        const key = mapShiftKey(user.shift);
        if (key) map.set(String(user.id_operator), key);
      }
    } catch {
      // Sin acceso al listado de usuarios se usa el turno de los operarios de la línea.
    }
    return map;
  }

  async loadAllReinspections(): Promise<ReportReinspectionAPI[]> {
    try {
      return await this.getAllPages<ReportReinspectionAPI>(
        "/reinspections",
        reportReinspectionSchema,
      );
    } catch {
      return [];
    }
  }
}
