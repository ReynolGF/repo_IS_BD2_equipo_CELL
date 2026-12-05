import type { Task } from "../../domain/models/entities/Task";
import type { CreateTaskDto } from "../dto/CreateTaskDto";
import type { TaskRepository } from "../../domain/repositories/TaskRepository";

export class CreateTaskUseCase {
  private readonly taskService: TaskRepository;
  constructor(taskService: TaskRepository) {
    this.taskService = taskService;
  }

  execute(task: CreateTaskDto): Promise<Task | null> {
    return this.taskService.createTask(task);
  }
}
