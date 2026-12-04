import type { Task } from "../../domain/models/entities/Task";
import type { TaskAPI } from "./TaskAPI";

export class TaskMapper {
  static toDomain(api: TaskAPI): Task {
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
