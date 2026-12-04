import type { Task } from "../../domain/models/entities/Task";
import type { TaskRepository } from "../../domain/repositories/TaskRepository";

export class DeleteTaskUseCase {
  private readonly taskService: TaskRepository;
  constructor(taskService: TaskRepository) {
    this.taskService = taskService;
  }

  execute(taskId: string): Promise<Task | null> {
    return this.taskService.deleteTask(taskId);
  }
}
