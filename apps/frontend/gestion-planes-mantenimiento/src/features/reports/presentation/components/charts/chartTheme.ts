import type { Criticality, TaskType } from "#/shared/types/domain";
import type { PieTone } from "./chartTypes";

export const CRITICALITY_DISPLAY_ORDER: Criticality[] = [
  "high",
  "medium",
  "low",
];

export const CRITICALITY_COLORS: Record<Criticality, string> = {
  high: "var(--criticality-alta)",
  medium: "var(--criticality-media)",
  low: "var(--criticality-baja)",
};

export const TASK_TYPE_COLORS: Record<TaskType, string> = {
  preventive: "var(--type-preventivo)",
  corrective: "var(--type-correctivo)",
  predictive: "var(--type-predictivo)",
};

export const PIE_TONE_COLORS: Record<PieTone, string> = {
  ...TASK_TYPE_COLORS,
  "system-1": "var(--primary)",
  "system-2": "var(--accent)",
  "system-3": "var(--info)",
  "system-4": "var(--warning)",
  "system-5": "var(--danger)",
  "system-6": "var(--success)",
};

export const SYSTEM_PIE_TONES: PieTone[] = [
  "system-1",
  "system-2",
  "system-3",
  "system-4",
  "system-5",
  "system-6",
];
