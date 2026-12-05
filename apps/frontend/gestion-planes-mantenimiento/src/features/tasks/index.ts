import { CreateTaskUseCase } from "./application/use-cases/CreateTaskUseCase";
import { DeleteTaskUseCase } from "./application/use-cases/DeleteTaskUseCase";
import { GetTasksUseCase } from "./application/use-cases/GetTasksUseCase";
import { GetTaskUseCase } from "./application/use-cases/GetTaskUseCase";
import { UpdateTaskUseCase } from "./application/use-cases/UpdateMaintenanceTaskUseCase";
import { TaskService } from "./infrastructure/services/TaskService";

const taskRepository = new TaskService();

export const getTasks = new GetTasksUseCase(taskRepository);
export const getTask = new GetTaskUseCase(taskRepository);
export const createTask = new CreateTaskUseCase(taskRepository);
export const updateTask = new UpdateTaskUseCase(taskRepository);
export const deleteTask = new DeleteTaskUseCase(taskRepository);
