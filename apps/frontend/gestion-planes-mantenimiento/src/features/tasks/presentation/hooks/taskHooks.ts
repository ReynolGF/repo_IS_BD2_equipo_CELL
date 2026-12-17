/**
 * Hooks CRUD de tareas; las mutaciones invalidan tareas, panel y reportes.
 */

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

/**
 * Consulta el catálogo visible de tareas.
 */
export const useTasks = () => taskCrud.useList();
/**
 * Consulta el detalle de una tarea por id.
 */
export const useTask = (id: string | undefined) => taskCrud.useDetail(id);
/**
 * Mutación de creación de tarea; invalida tareas, panel y reportes.
 */
export const useCreateTask = () => taskCrud.useCreate();
/**
 * Mutación de actualización de tarea; invalida tareas, panel y reportes.
 */
export const useUpdateTask = () => taskCrud.useUpdate();
/**
 * Mutación de eliminación de tarea; invalida tareas, panel y reportes.
 */
export const useDeleteTask = () => taskCrud.useRemove();
