import type { MaintenanceType } from "../MaintenanceType";
import type { Criticality } from "../Criticality";

export interface Task {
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
  duration: number;
  timesExecuted: number;
  createdAt: Date;
  usageCount?: number;
}
