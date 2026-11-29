import type { MaintenanceType } from "../../domain/models/MaintenanceType";
import type { Severity } from "../../domain/models/Severity";

export interface MaintenanceTaskAPI {
  id: string;
  name: string;
  system: string;
  line: string;
  type: MaintenanceType;
  severity: Severity;
  author: string;
  duration: number;
  timesExecuted: number;
  createdAt?: string;
}
