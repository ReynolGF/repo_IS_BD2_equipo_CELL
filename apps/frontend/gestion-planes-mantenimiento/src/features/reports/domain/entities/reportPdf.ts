/** Endpoints de `/reports/*` que el backend renderiza como PDF con `format=pdf` (RF33). */
export type ReportPdfKind =
  | "line-plans"
  | "top-tasks"
  | "validated-plans"
  | "operator-performance"
  | "lines-comparison"
  | "criticality-performance"
  | "top-non-compliance"
  | "reinspection-vs-shift";

type ReportPdfOrder = "asc" | "desc";

/**
 * Opciones de una petición PDF: `kind` (`/reports/*`), `params`, `sortBy` y `order`.
 */
export interface ReportPdfOptions {
  kind: ReportPdfKind;
  /** Parámetros de filtrado del endpoint (`id_line`, `id_plan`, `id_technician`, etc.). */
  params?: Record<string, string | number | boolean | undefined>;
  /** Clave de columna del backend para ordenar el PDF (RF34). */
  sortBy?: string;
  order?: ReportPdfOrder;
}

/**
 * Archivo PDF descargado: `blob` y `filename`.
 */
export interface ReportPdfFile {
  blob: Blob;
  filename: string;
}

/** Orden activo de la tabla visible, usado para ordenar también el PDF. */
export type ReportTableSort = {
  key: string;
  direction: "asc" | "desc";
} | null;
