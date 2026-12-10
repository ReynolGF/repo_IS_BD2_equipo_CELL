import type { LineSystemSummary } from "../../domain/models/Line";

export interface LineAPI {
  id: string;
  name: string;
  process: string;
  equipment: LineSystemSummary[];
  equipmentCount: number;
  atRiskCount: number;
  activePlans: number;
  compliance: number;
}
