import type { Task } from "../../domain/models/entities/Task";
import type { TaskAPI } from "./TaskAPI";

export class TaskMapper {
  static toDomain(api: TaskAPI): Task {
    return {
      id: api.id,
      title: api.title,
      description: api.description,
      systemId: api.systemId,
      systemName: api.systemName, // Assuming systemName is not available in TaskAPI, set it to an empty string or fetch it from another source if needed
      lineId: api.lineId,
      lineName: api.lineName, // Assuming lineName is not available in TaskAPI, set it to an empty string or fetch it from another source if needed
      type: api.type,
      criticality: api.criticality,
      createdById: api.createdById,
      createdByName: api.createdByName, // Assuming createdByName is not available in TaskAPI, set it to an empty string or fetch it from another source if needed
      timesExecuted: api.timesExecuted,
      duration: api.duration,
      createdAt: api.createdAt ? new Date(api.createdAt) : new Date(),
    };
  }
}
