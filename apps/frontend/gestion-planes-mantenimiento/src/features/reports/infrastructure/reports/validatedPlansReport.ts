import type {
  ReportFilter,
  ValidatedPlanReport,
  ValidatedPlanReportRow,
} from "../../domain/entities/reports";
import type { BackendReport } from "../mappers/ReportAPI";
import type { ReportGateway } from "../services/ReportGateway";
import {
  asDate,
  asString,
  cutoffDate,
  formatPlanCode,
  mapPlanStatus,
  tableRows,
  type LineOption,
  type PlanInfo,
  type TechnicianOption,
} from "./reportUtils";

interface TechnicianReportEntry {
  technician: TechnicianOption;
  report: BackendReport;
}

function mapValidatedPlans(
  entries: TechnicianReportEntry[],
  lines: LineOption[],
  filter: ReportFilter,
  planInfoById?: Map<string, PlanInfo>,
): ValidatedPlanReport {
  const selectedLine = filter.lineId
    ? lines.find((line) => line.id === filter.lineId)
    : undefined;
  const cutoff = cutoffDate(filter.days);
  const rows: ValidatedPlanReportRow[] = entries.flatMap(
    ({ technician, report }) =>
      tableRows(report, "validations")
        .map((row) => {
          const planId = asString(row.id_plan);
          const reviewedAt = asDate(row.validation_date);
          const info = planInfoById?.get(planId);
          return {
            planId,
            planCode: info?.code ?? formatPlanCode(planId, null),
            planStatus: mapPlanStatus(row.status),
            planCreatedAt: info?.createdAt ?? null,
            planCreatedByName: info?.createdByName ?? null,
            planCriticality: info?.criticality ?? null,
            lineName: asString(row.line, "Línea"),
            reviewerId: technician.id,
            reviewerName: technician.name,
            reviewedAt,
            observations: asString(row.observations),
          } satisfies ValidatedPlanReportRow;
        })
        .filter((row) => {
          if (
            selectedLine &&
            row.lineName.trim().toLowerCase() !==
              selectedLine.name.trim().toLowerCase()
          ) {
            return false;
          }
          return row.reviewedAt.getTime() >= cutoff.getTime();
        }),
  );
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

export async function getValidatedPlansReport(
  gateway: ReportGateway,
  filter: ReportFilter,
): Promise<ValidatedPlanReport> {
  const lines = await gateway.loadLines();
  const [technicians, planInfoById] = await Promise.all([
    gateway.loadTechnicians(),
    gateway.loadPlanInfoMap(),
  ]);
  if (technicians.length === 0) {
    return mapValidatedPlans([], lines, filter, planInfoById);
  }
  const entries = await Promise.all(
    technicians.map(async (technician) => ({
      technician,
      report: await gateway.fetchReport("validated-plans", {
        id_technician: technician.id,
      }),
    })),
  );
  return mapValidatedPlans(entries, lines, filter, planInfoById);
}
