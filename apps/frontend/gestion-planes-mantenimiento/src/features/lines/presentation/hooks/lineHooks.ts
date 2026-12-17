/**
 * Hooks CRUD de líneas generados con `createCrudHooks`; cada mutación invalida `lineKeys.all` y `dashboardKeys.all`.
 */

import { createCrudHooks } from "#/shared/query/createCrudHooks";
import { dashboardKeys, lineKeys } from "#/shared/query/queryKeys";
import type {
  CreateLineDto,
  UpdateLineDto,
} from "../../application/schemas/line.schemas";
import { lineUseCases } from "../../composition";
import type { Line } from "../../domain/models/Line";

const lineCrud = createCrudHooks<Line, CreateLineDto, UpdateLineDto>({
  keys: {
    all: lineKeys.all,
    list: lineKeys.list,
    detail: lineKeys.detail,
  },
  list: () => lineUseCases.getLines(),
  detail: (id) => lineUseCases.getLine(id),
  create: (dto) => lineUseCases.createLine(dto),
  update: (dto) => lineUseCases.updateLine(dto),
  remove: (id) => lineUseCases.deleteLine(id),
  invalidate: [dashboardKeys.all],
});

/**
 * Consulta la lista de líneas (`lineUseCases.getLines`).
 */
export const useLines = () => lineCrud.useList();
/**
 * Consulta el detalle de una línea por id (deshabilitado si el id es `undefined`).
 */
export const useLine = (id: string | undefined) => lineCrud.useDetail(id);
/**
 * Mutación para crear líneas; invalida líneas y panel.
 */
export const useCreateLine = () => lineCrud.useCreate();
/**
 * Mutación para actualizar líneas; invalida líneas y panel.
 */
export const useUpdateLine = () => lineCrud.useUpdate();
/**
 * Mutación para eliminar líneas; invalida líneas y panel.
 */
export const useDeleteLine = () => lineCrud.useRemove();
