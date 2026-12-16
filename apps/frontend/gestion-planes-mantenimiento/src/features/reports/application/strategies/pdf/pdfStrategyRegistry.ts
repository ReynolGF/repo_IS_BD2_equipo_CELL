import {
  criticalityReinspectionsPdfStrategy,
} from "./criticalityReinspectionsPdfStrategy";
import { generatedPlansPdfStrategy } from "./generatedPlansPdfStrategy";
import { mostExecutedTasksPdfStrategy } from "./mostExecutedTasksPdfStrategy";
import { operatorPerformancePdfStrategy } from "./operatorPerformancePdfStrategy";
import { planPerformancePdfStrategy } from "./planPerformancePdfStrategy";
import type { PdfStrategyFor, ReportPdfStrategyKey } from "./ReportPdfStrategy";
import { validatedPlansPdfStrategy } from "./validatedPlansPdfStrategy";

/** Registry de estrategias de exportación: una por tipo de reporte. */
export const PDF_STRATEGY_REGISTRY: {
  [K in ReportPdfStrategyKey]: PdfStrategyFor<K>;
} = {
  "generated-plans": generatedPlansPdfStrategy,
  "most-executed-tasks": mostExecutedTasksPdfStrategy,
  "validated-plans": validatedPlansPdfStrategy,
  "operator-performance": operatorPerformancePdfStrategy,
  "plan-performance": planPerformancePdfStrategy,
  "criticality-reinspections": criticalityReinspectionsPdfStrategy,
};

export function getPdfStrategy<K extends ReportPdfStrategyKey>(
  key: K,
): PdfStrategyFor<K> {
  return PDF_STRATEGY_REGISTRY[key];
}

export type {
  PdfStrategyFor,
  ReportPdfContexts,
  ReportPdfStrategyKey,
} from "./ReportPdfStrategy";
