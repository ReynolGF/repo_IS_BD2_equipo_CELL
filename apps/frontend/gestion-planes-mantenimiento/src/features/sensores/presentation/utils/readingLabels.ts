/**
 * Tonos de badge para estados operativos y etiquetas de granularidad de estadísticas.
 */

import type { BadgeTone } from "#/shared/types/ui";
import type {
  RawSystemStatus,
  ReadingGranularity,
} from "../../domain/entities/sensorReading";

/**
 * Tono de badge por estado operativo del backend.
 */
export const STATUS_TONES: Record<RawSystemStatus, BadgeTone> = {
  operational: "success",
  under_maintenance: "warning",
  faulty: "danger",
  stopped: "neutral",
};

/**
 * Etiquetas en español de las granularidades (`none`, `hour`, `day`).
 */
export const GRANULARITY_LABELS: Record<ReadingGranularity, string> = {
  none: "Sin agrupar",
  hour: "Por hora",
  day: "Por día",
};
