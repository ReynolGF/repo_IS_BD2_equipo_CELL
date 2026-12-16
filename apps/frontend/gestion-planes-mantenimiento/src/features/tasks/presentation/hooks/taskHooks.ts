import { createCrudHooks } from "#/shared/query/createCrudHooks";
import { dashboardKeys, reportKeys, taskKeys } from "#/shared/query/queryKeys";
import type {
  CreateTaskDto,
  UpdateTaskDto,
} from "../../application/schemas/task.schemas";
import { taskUseCases } from "../../composition";
import type { Task } from "../../domain/models/entities/Task";

const taskCrud = createCrudHooks<Task, CreateTaskDto, UpdateTaskDto>({
  keys: {
    all: taskKeys.all,
    list: taskKeys.list,
    detail: taskKeys.detail,
  },
  list: () => taskUseCases.getTasks(),
  detail: (id) => taskUseCases.getTask(id),
  create: (dto) => taskUseCases.createTask(dto),
  update: (dto) => taskUseCases.updateTask(dto),
  remove: (id) => taskUseCases.deleteTask(id),
  invalidate: [dashboardKeys.all, reportKeys.all],
});

export const useTasks = () => taskCrud.useList();
export const useTask = (id: string | undefined) => taskCrud.useDetail(id);
export const useCreateTask = () => taskCrud.useCreate();
export const useUpdateTask = () => taskCrud.useUpdate();
export const useDeleteTask = () => taskCrud.useRemove();
