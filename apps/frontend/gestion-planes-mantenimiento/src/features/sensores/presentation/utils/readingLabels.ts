import type { BadgeTone } from "#/shared/types/ui";
import type {
  RawSystemStatus,
  ReadingGranularity,
} from "../../domain/entities/sensorReading";

export const STATUS_TONES: Record<RawSystemStatus, BadgeTone> = {
  operational: "success",
  under_maintenance: "warning",
  faulty: "danger",
  stopped: "neutral",
};

export const GRANULARITY_LABELS: Record<ReadingGranularity, string> = {
  none: "Sin agrupar",
  hour: "Por hora",
  day: "Por día",
};
