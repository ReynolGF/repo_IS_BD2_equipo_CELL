import type {
  ReportPdfOptions,
  ReportTableSort,
} from "../../../domain/entities/reportPdf";

/** Traduce el orden visible de la tabla a `sort_by`/`order` del backend (RF34). */
export function pdfSortParams(
  sort: ReportTableSort,
  sortMap: Record<string, string>,
): Pick<ReportPdfOptions, "sortBy" | "order"> {
  if (!sort) return {};
  const sortBy = sortMap[sort.key];
  if (!sortBy) return {};
  return { sortBy, order: sort.direction };
}
