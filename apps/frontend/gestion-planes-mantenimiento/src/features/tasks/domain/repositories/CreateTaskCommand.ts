import type { Criticality } from "../models/Criticality";
import type { MaintenanceType } from "../models/MaintenanceType";

export interface CreateTaskCommand {
  title?: string;
  description: string;
  systemId: string;
  lineId?: string;
  type: MaintenanceType;
  criticality: Criticality;
  duration?: number;
}
