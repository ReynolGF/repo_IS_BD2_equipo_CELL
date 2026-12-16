/**
 * Hooks CRUD de técnicos; las mutaciones invalidan técnicos y panel.
 */

import { createCrudHooks } from "#/shared/query/createCrudHooks";
import { dashboardKeys, technicianKeys } from "#/shared/query/queryKeys";
import type {
  CreateTechnicianDto,
  UpdateTechnicianDto,
} from "../../application/schemas/technician.schemas";
import { technicianUseCases } from "../../composition";
import type { Technician } from "../../domain/models/Technician";

const technicianCrud = createCrudHooks<
  Technician,
  CreateTechnicianDto,
  UpdateTechnicianDto
>({
  keys: {
    all: technicianKeys.all,
    list: technicianKeys.list,
    detail: technicianKeys.detail,
  },
  list: () => technicianUseCases.getTechnicians(),
  detail: (id) => technicianUseCases.getTechnician(id),
  create: (dto) => technicianUseCases.createTechnician(dto),
  update: (dto) => technicianUseCases.updateTechnician(dto),
  remove: (id) => technicianUseCases.deleteTechnician(id),
  invalidate: [dashboardKeys.all],
});

/**
 * Consulta la lista de técnicos con métricas.
 */
export const useTechnicians = () => technicianCrud.useList();
/**
 * Consulta el detalle de un técnico por id.
 */
export const useTechnician = (id: string | undefined) =>
  technicianCrud.useDetail(id);
/**
 * Mutación de creación de técnico.
 */
export const useCreateTechnician = () => technicianCrud.useCreate();
/**
 * Mutación de actualización de técnico.
 */
export const useUpdateTechnician = () => technicianCrud.useUpdate();
/**
 * Mutación de baja lógica (desactivación) de técnico.
 */
export const useDeleteTechnician = () => technicianCrud.useRemove();
