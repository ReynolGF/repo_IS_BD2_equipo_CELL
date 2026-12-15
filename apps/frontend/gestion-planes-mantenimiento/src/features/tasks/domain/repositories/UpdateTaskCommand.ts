import type { Criticality } from "../models/Criticality";
import type { MaintenanceType } from "../models/MaintenanceType";

export interface UpdateTaskCommand {
  id: string;
  title?: string;
  description?: string;
  systemId?: string;
  type?: MaintenanceType;
  criticality?: Criticality;
}
