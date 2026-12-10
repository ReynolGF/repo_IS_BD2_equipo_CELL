import type { Criticality } from "#/features/tasks/domain/models/Criticality";
import type { SystemStatus } from "../../domain/models/SystemStatus";

export interface CreateSystemDto {
  name: string;
  code: string;
  lineId: string;
  criticality: Criticality;
  status?: SystemStatus;
}
