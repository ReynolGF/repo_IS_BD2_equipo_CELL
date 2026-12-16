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

export const useTechnicians = () => technicianCrud.useList();
export const useTechnician = (id: string | undefined) =>
  technicianCrud.useDetail(id);
export const useCreateTechnician = () => technicianCrud.useCreate();
export const useUpdateTechnician = () => technicianCrud.useUpdate();
export const useDeleteTechnician = () => technicianCrud.useRemove();
