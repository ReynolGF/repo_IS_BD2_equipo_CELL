/**
 * Composition root de tareas: instancia `TaskService` con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createTaskUseCases } from "./application/taskUseCases";
import { TaskService } from "./infrastructure/services/TaskService";

/**
 * Casos de uso de tareas respaldados por `TaskService`.
 */
export const taskUseCases = createTaskUseCases(new TaskService(httpClient));
