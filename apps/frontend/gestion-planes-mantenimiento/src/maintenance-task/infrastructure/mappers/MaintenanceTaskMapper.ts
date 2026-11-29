import type { MaintenanceTask } from "../../domain/models/entities/MaintenanceTask";
import type { MaintenanceTaskAPI } from "./MaintenanceTaskAPI";

export class MaintenanceTaskMapper {
  static toDomain(api: MaintenanceTaskAPI): MaintenanceTask {
    return {
      id: api.id,
      name: api.name,
      system: api.system,
      line: api.line,
      type: api.type,
      severity: api.severity,
      author: api.author,
      timesExecuted: api.timesExecuted,
      duration: api.duration,
    };
  }
}
