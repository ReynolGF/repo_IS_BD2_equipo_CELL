/**
 * Hooks CRUD de sistemas/equipos con `createCrudHooks`; la lista acepta `enabled` e `includeCriticality` y las mutaciones invalidan sistemas y panel.
 */

import { createCrudHooks } from "#/shared/query/createCrudHooks";
import { dashboardKeys, systemKeys } from "#/shared/query/queryKeys";
import type {
  CreateSystemDto,
  UpdateSystemDto,
} from "../../application/schemas/system.schemas";
import { systemUseCases } from "../../composition";
import type { System } from "../../domain/models/System";

const systemCrud = createCrudHooks<
  System,
  CreateSystemDto,
  UpdateSystemDto,
  [enabled?: boolean, includeCriticality?: boolean]
>({
  keys: {
    all: systemKeys.all,
    list: (_enabled = true, includeCriticality = true) =>
      systemKeys.list(includeCriticality),
    detail: systemKeys.detail,
  },
  list: (_enabled = true, includeCriticality = true) =>
    systemUseCases.getSystems({ includeCriticality }),
  listEnabled: (enabled = true) => enabled,
  detail: (id) => systemUseCases.getSystem(id),
  create: (dto) => systemUseCases.createSystem(dto),
  update: (dto) => systemUseCases.updateSystem(dto),
  remove: (id) => systemUseCases.deleteSystem(id),
  invalidate: [dashboardKeys.all],
});

/**
 * Consulta equipos (`useSystems(enabled = true, includeCriticality = true)`).
 */
export const useSystems = (enabled = true, includeCriticality = true) =>
  systemCrud.useList(enabled, includeCriticality);
/**
 * Consulta el detalle de un equipo por id.
 */
export const useSystem = (id: string | undefined) => systemCrud.useDetail(id);
/**
 * Mutación de creación de equipo; invalida sistemas y panel.
 */
export const useCreateSystem = () => systemCrud.useCreate();
/**
 * Mutación de actualización de equipo; invalida sistemas y panel.
 */
export const useUpdateSystem = () => systemCrud.useUpdate();
/**
 * Mutación de eliminación de equipo; invalida sistemas y panel.
 */
export const useDeleteSystem = () => systemCrud.useRemove();
