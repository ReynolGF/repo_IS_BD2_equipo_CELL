import type { Task } from "../../domain/models/entities/Task";
import type { TaskRepository } from "../../domain/repositories/TaskRepository";

export class GetTasksUseCase {
  private readonly taskService: TaskRepository;
  constructor(taskService: TaskRepository) {
    this.taskService = taskService;
  }
  execute(): Promise<Task[]> {
    return this.taskService.getAllTasks();
  }
}
