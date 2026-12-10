import type { Criticality } from "#/features/tasks/domain/models/Criticality";
import type { SystemStatus } from "../../domain/models/SystemStatus";

export interface SystemAPI {
  id: string;
  name: string;
  code: string;
  lineId: string;
  lineName: string;
  criticality: Criticality;
  status: SystemStatus;
  statusUpdatedAt: Date;
}
