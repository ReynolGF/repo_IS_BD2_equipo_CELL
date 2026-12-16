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

export const useLines = () => lineCrud.useList();
export const useLine = (id: string | undefined) => lineCrud.useDetail(id);
export const useCreateLine = () => lineCrud.useCreate();
export const useUpdateLine = () => lineCrud.useUpdate();
export const useDeleteLine = () => lineCrud.useRemove();
