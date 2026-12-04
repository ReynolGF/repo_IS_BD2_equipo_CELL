import type { Task } from "../../domain/models/entities/Task";
import type { CreateTaskDTO } from "../DTOs/CreateTaskDTO";

import type { TaskRepository } from "../../domain/repositories/TaskRepository";

export class CreateTaskUseCase {
  private readonly taskService: TaskRepository;
  constructor(taskService: TaskRepository) {
    this.taskService = taskService;
  }

  execute(task: CreateTaskDTO): Promise<Task | null> {
    return this.taskService.createTask(task);
  }
}
