import type { Task } from "../../domain/models/entities/Task";
import type { TaskRepository } from "../../domain/repositories/TaskRepository";
import type { CreateTaskDto } from "../dto/CreateTaskDto";

export class CreateTaskUseCase {
  private readonly taskService: TaskRepository;
  constructor(taskService: TaskRepository) {
    this.taskService = taskService;
  }

  execute(task: CreateTaskDto): Promise<Task> {
    return this.taskService.createTask(task);
  }
}
