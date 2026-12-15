export interface Line {
  id: string;
  name: string;
  process: string;
  equipment: LineSystemSummary[];
  equipmentCount: number;
  atRiskCount: number;
  /** El backend no expone planes por línea; se muestra como no disponible. */
  activePlans: number | null;
  /** El backend no expone cumplimiento por línea; se muestra como no disponible. */
  compliance: number | null;
}
export interface LineSystemSummary {
  id: string;
  name: string;
  status: SystemStatus;
}

type SystemStatus = "operative" | "in-risk" | "stoped";
