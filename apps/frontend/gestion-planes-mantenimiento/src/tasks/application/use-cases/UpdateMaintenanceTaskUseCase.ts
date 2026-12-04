import type { Task } from "../../domain/models/entities/Task";
import type { UpdateTaskDTO } from "../DTOs/UpdateTaskDTO";
import type { TaskRepository } from "../../domain/repositories/TaskRepository";

export class UpdateTaskUseCase {
  private readonly taskService: TaskRepository;
  constructor(taskService: TaskRepository) {
    this.taskService = taskService;
  }

  execute(task: UpdateTaskDTO): Promise<Task | null> {
    return this.taskService.updateTask(task);
  }
}
