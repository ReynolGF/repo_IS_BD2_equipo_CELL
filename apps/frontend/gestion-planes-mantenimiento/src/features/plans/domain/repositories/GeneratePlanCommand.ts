import type { Criticality } from "#/shared/types/domain";

/** Datos para generar un plan en el backend. */
export interface GeneratePlanCommand {
  lineId: string;
  criticality: Criticality;
  preventivePercentage: number;
  correctivePercentage: number;
  predictivePercentage: number;
  /** Número de sistemas/equipos que debe cubrir el plan. */
  systemCoverage: number;
  totalTaskCount: number;
  originRevisionId?: string;
  taskIds?: string[];
  strategy?: "proximity" | "most_critical";
}
