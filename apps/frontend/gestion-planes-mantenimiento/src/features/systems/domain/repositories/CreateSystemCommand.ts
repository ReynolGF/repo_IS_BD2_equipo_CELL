import type { Criticality } from "#/features/tasks/domain/models/Criticality";
import type { SystemStatus } from "../models/SystemStatus";

export interface CreateSystemCommand {
  name: string;
  code: string;
  lineId: string;
  criticality: Criticality;
  status?: SystemStatus;
}
