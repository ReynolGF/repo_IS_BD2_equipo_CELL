/**
 * Contrato de las estrategias de exportación PDF: contexto por tipo de reporte y método `buildRequests`.
 */

import type {
  OperatorSeverityReport,
  ValidatedPlanReportRow,
} from "../../../domain/entities/reports";
import type {
  ReportPdfOptions,
  ReportTableSort,
} from "../../../domain/entities/reportPdf";

/**
 * Contexto que cada estrategia necesita para construir las peticiones de PDF.
 * Cada reporte tiene su propia forma de agrupar filas (por línea, revisor, plan…).
 */
export interface ReportPdfContexts {
  "generated-plans": {
    lineId: string;
    lineIds: string[];
    sort: ReportTableSort;
  };
  "most-executed-tasks": {
    lineId: string;
    lineIds: string[];
    sort: ReportTableSort;
  };
  "validated-plans": {
    rows: ValidatedPlanReportRow[];
    sort: ReportTableSort;
  };
  "operator-performance": {
    report: OperatorSeverityReport | undefined;
    sort: ReportTableSort;
  };
  "plan-performance": {
    lineId: string;
    sort: ReportTableSort;
  };
  "criticality-reinspections": {
    lineId: string;
  };
}

/**
 * Claves de los seis reportes con estrategia PDF.
 */
export type ReportPdfStrategyKey = keyof ReportPdfContexts;

/** Estrategia de exportación PDF: decide endpoints, parámetros y orden. */
export interface PdfStrategyFor<K extends ReportPdfStrategyKey> {
  readonly kind: K;
  buildRequests(context: ReportPdfContexts[K]): ReportPdfOptions[];
}
