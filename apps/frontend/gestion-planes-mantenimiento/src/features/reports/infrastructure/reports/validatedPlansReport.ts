/**
 * Cálculo del reporte 03 (planes validados por revisor).
 *
 * Se construye a partir de las validaciones incluidas en el detalle de cada plan accesible
 * (`GET /plans/{id}` → `validations`), en lugar de enumerar técnicos con
 * `GET /users?occupation=technician` (que el backend restringe a administradores). Así el
 * reporte funciona para todos los roles con el alcance de líneas que aplica el backend:
 * admin/jefe ven todos los planes; técnico los de sus líneas; operario sus planes asignados
 * (`GET /operators/me/plans`).
 */

import type {
  ReportFilter,
  ValidatedPlanReport,
  ValidatedPlanReportRow,
} from "../../domain/entities/reports";
import type { ReportPlanSummaryAPI } from "../mappers/ReportAPI";
import type { ReportGateway } from "../services/ReportGateway";
import {
  asDate,
  asNullableDate,
  asString,
  cutoffDate,
  formatPlanCode,
  mapCriticality,
  mapPlanStatus,
  type PlanInfo,
} from "./reportUtils";

function toPlanInfoFromSummary(api: ReportPlanSummaryAPI): PlanInfo {
  const id = String(api.id_plan ?? "");
  const createdAt = asNullableDate(api.creation_date);
  return {
    id,
    code: formatPlanCode(id, createdAt),
    lineId: String(api.id_line ?? ""),
    lineName: asString(api.line_name, "Línea"),
    createdByName: asString(api.creator_name, "-"),
    createdAt,
    status: mapPlanStatus(api.status),
    criticality: asString(api.criticality_level)
      ? mapCriticality(api.criticality_level)
      : null,
  };
}

async function loadAccessiblePlanSummaries(
  gateway: ReportGateway,
): Promise<ReportPlanSummaryAPI[]> {
  try {
    return await gateway.loadAllPlanSummaries();
  } catch {
    // El operario no puede usar GET /plans: el backend le permite sus planes asignados.
    return gateway.loadOperatorPlanSummaries();
  }
}

/**
 * Construye el reporte de planes validados por revisor.
 *
 * Carga los planes accesibles para el rol, sus detalles (con las validaciones registradas) y
 * aplica el filtro de línea y el corte por fecha de validación (`days`) en el cliente.
 *
 * @param gateway - Acceso HTTP a planes y detalles.
 * @param filter - Filtro de línea, periodo y líneas visibles del rol.
 * @returns Filas ordenadas por fecha de validación descendente, gráfico por revisor y resumen.
 */
export async function getValidatedPlansReport(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<ValidatedPlanReport> {
  const lines = filter.lineIds
    ? await gateway.resolveLines(filter.lineId, filter.lineIds)
    : await gateway.resolveLines(filter.lineId);
  if (lines.length === 0) {
    return {
      rows: [],
      chart: [],
      summary: { validated: 0, reviewers: 0, latest: null },
    };
  }
  const lineNames = new Map(lines.map((line) => [line.id, line.name]));
  // Si la sesión pide una línea concreta, solo se aceptan planes de esa línea.
  const allowedLineIds = new Set(
    filter.lineId
      ? lines.filter((line) => line.id === filter.lineId).map((line) => line.id)
      : lines.map((line) => line.id),
  );

  const summaries = await loadAccessiblePlanSummaries(gateway);
  const scoped = summaries.filter((summary) =>
    allowedLineIds.has(String(summary.id_line)),
  );
  const details = await gateway.loadPlanDetails(
    scoped.map((summary) => String(summary.id_plan)),
  );

  const cutoff = cutoffDate(filter.days);
  const rows: ValidatedPlanReportRow[] = [];
  for (const summary of scoped) {
    const id = String(summary.id_plan);
    const detail = details.get(id);
    const info = toPlanInfoFromSummary(summary);
    const lineName = lineNames.get(info.lineId) ?? info.lineName;
    for (const validation of detail?.validations ?? []) {
      const reviewedAt = asDate(validation.validation_date);
      if (reviewedAt.getTime() < cutoff.getTime()) continue;
      const reviewerId = String(validation.id_technician);
      rows.push({
        planId: id,
        planCode: info.code,
        planStatus: info.status,
        planCreatedAt: info.createdAt,
        planCreatedByName: info.createdByName,
        planCriticality: info.criticality,
        lineName,
        reviewerId,
        reviewerName: asString(
          validation.technician_name,
          `Técnico #${reviewerId}`,
        ),
        reviewedAt,
        observations: asString(validation.observations),
      });
    }
  }
  rows.sort((a, b) => b.reviewedAt.getTime() - a.reviewedAt.getTime());

  const byReviewer = new Map<string, number>();
  for (const row of rows) {
    byReviewer.set(
      row.reviewerName,
      (byReviewer.get(row.reviewerName) ?? 0) + 1,
    );
  }

  return {
    rows,
    chart: [...byReviewer.entries()].map(([label, value]) => ({
      label,
      value,
    })),
    summary: {
      validated: rows.length,
      reviewers: byReviewer.size,
      latest: rows[0]?.reviewedAt ?? null,
    },
  };
}
