/**
 * Hooks CRUD de operarios; las mutaciones invalidan operarios, turnos, ejecución y panel.
 */

import { createCrudHooks } from "#/shared/query/createCrudHooks";
import {
  dashboardKeys,
  executionKeys,
  operatorKeys,
  shiftKeys,
} from "#/shared/query/queryKeys";
import type {
  CreateOperatorDto,
  UpdateOperatorDto,
} from "../../application/schemas/operator.schemas";
import { operatorUseCases } from "../../composition";
import type { Operator } from "../../domain/models/Operator";

const operatorCrud = createCrudHooks<
  Operator,
  CreateOperatorDto,
  UpdateOperatorDto
>({
  keys: {
    all: operatorKeys.all,
    list: operatorKeys.list,
    detail: operatorKeys.detail,
  },
  list: () => operatorUseCases.getOperators(),
  detail: (id) => operatorUseCases.getOperator(id),
  create: (dto) => operatorUseCases.createOperator(dto),
  update: (dto) => operatorUseCases.updateOperator(dto),
  remove: (id) => operatorUseCases.deleteOperator(id),
  invalidate: [shiftKeys.all, executionKeys.all, dashboardKeys.all],
});

/**
 * Consulta la lista de operarios con métricas.
 */
export const useOperators = () => operatorCrud.useList();
/**
 * Consulta el detalle de un operario por id.
 */
export const useOperator = (id: string | undefined) =>
  operatorCrud.useDetail(id);
/**
 * Mutación de creación de operario.
 */
export const useCreateOperator = () => operatorCrud.useCreate();
/**
 * Mutación de actualización de operario.
 */
export const useUpdateOperator = () => operatorCrud.useUpdate();
/**
 * Mutación de baja lógica (desactivación) de operario.
 */
export const useDeleteOperator = () => operatorCrud.useRemove();
