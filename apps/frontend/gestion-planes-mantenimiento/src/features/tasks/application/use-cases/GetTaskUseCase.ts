import type { Task } from "../../domain/models/entities/Task";
import type { TaskRepository } from "../../domain/repositories/TaskRepository";

export class GetTaskUseCase {
  private readonly taskService: TaskRepository;
  constructor(taskService: TaskRepository) {
    this.taskService = taskService;
  }
  execute(id: string): Promise<Task | null> {
    return this.taskService.getTaskById(id);
  }
}
