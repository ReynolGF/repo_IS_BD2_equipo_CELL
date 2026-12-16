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
  TechnicianUserAPI,
} from "../mappers/ReportAPI";
import {
  backendReportSchema,
  lineOperatorListSchema,
  reportAssignmentListSchema,
  reportInterventionListSchema,
  reportLinePageSchema,
  reportOperatorShiftSchema,
  reportPlanDetailSchema,
  reportPlanSummarySchema,
  reportReinspectionSchema,
  reportTechnicianSchema,
} from "../schemas/reportApi.schema";
import {
  asString,
  mapShiftKey,
  toPlanInfo,
  type LineOption,
  type LoadedPlan,
  type PlanInfo,
  type ShiftKey,
  type TechnicianOption,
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

  async resolveLines(lineId: string | undefined): Promise<LineOption[]> {
    const lines = await this.loadLines();
    if (!lineId) return lines;
    const selected = lines.filter((line) => line.id === lineId);
    return selected.length > 0 ? selected : [{ id: lineId, name: lineId }];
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

  async loadTechnicians(): Promise<TechnicianOption[]> {
    const users = await this.getAllPages<TechnicianUserAPI>(
      "/users?occupation=technician",
      reportTechnicianSchema,
    );
    const found = new Map<string, TechnicianOption>();
    for (const user of users) {
      if (user.id_technician == null) continue;
      const id = String(user.id_technician);
      found.set(id, {
        id,
        name: asString(user.name, `Técnico #${id}`),
      });
    }
    return [...found.values()].sort((a, b) =>
      a.name.localeCompare(b.name, "es"),
    );
  }
}
