export interface Line {
  id: string;
  name: string;
  process: string;
  equipment: LineSystemSummary[];
  equipmentCount: number;
  atRiskCount: number;
  activePlans: number;
  compliance: number;
}
export interface LineSystemSummary {
  id: string;
  name: string;
  status: SystemStatus;
}

type SystemStatus = "operative" | "in-risk" | "stoped";
