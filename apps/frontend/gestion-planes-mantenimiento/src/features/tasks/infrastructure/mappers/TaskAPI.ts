import type { Criticality } from "../../domain/models/Criticality";
import type { MaintenanceType } from "../../domain/models/MaintenanceType";

export interface TaskAPI {
  id: string;
  title: string;
  description: string;
  systemId: string;
  systemName: string;
  lineId: string;
  lineName: string;
  type: MaintenanceType;
  criticality: Criticality;
  createdById: string;
  createdByName: string;
  timesExecuted: number;
  duration: number;
  createdAt: Date;
}
