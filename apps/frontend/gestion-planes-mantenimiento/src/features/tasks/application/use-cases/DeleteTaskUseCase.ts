import type { TaskRepository } from "../../domain/repositories/TaskRepository";

export class DeleteTaskUseCase {
  private readonly taskService: TaskRepository;
  constructor(taskService: TaskRepository) {
    this.taskService = taskService;
  }

  execute(taskId: string): Promise<void> {
    return this.taskService.deleteTask(taskId);
  }
}
