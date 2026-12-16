import { httpClient } from "#/app/httpClient";
import { createTaskUseCases } from "./application/taskUseCases";
import { TaskService } from "./infrastructure/services/TaskService";

export const taskUseCases = createTaskUseCases(new TaskService(httpClient));
