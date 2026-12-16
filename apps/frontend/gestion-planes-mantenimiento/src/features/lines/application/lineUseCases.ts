import { validateSchema } from "#/shared/validations/validateSchema";
import type { Line } from "../domain/models/Line";
import type { LineRepository } from "../domain/repositories/LineRepository";
import {
  createLineSchema,
  updateLineSchema,
  type CreateLineDto,
  type UpdateLineDto,
} from "./schemas/line.schemas";

export function createLineUseCases(repository: LineRepository) {
  return {
    getLines: (): Promise<Line[]> => repository.getAllLines(),
    getLine: (lineId: string): Promise<Line> =>
      repository.getLineById(lineId),
    createLine: (line: CreateLineDto): Promise<Line> =>
      repository.createLine(validateSchema(createLineSchema, line)),
    updateLine: (line: UpdateLineDto): Promise<Line> =>
      repository.updateLine(validateSchema(updateLineSchema, line)),
    deleteLine: (lineId: string): Promise<void> =>
      repository.deleteLine(lineId),
  };
}
