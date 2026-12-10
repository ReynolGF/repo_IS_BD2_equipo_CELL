import type { Line } from "../../domain/models/Line";
import type { CreateLineCommand } from "../../domain/repositories/CreateLineCommand";
import type { LineRepository } from "../../domain/repositories/LineRepository";
import type { UpdateLineCommand } from "../../domain/repositories/UpdateLineCommand";

export class LineService implements LineRepository {
  createLine(system: CreateLineCommand): Promise<Line> {
    throw new Error("Method not implemented.");
  }
  updateLine(system: UpdateLineCommand): Promise<Line> {
    throw new Error("Method not implemented.");
  }
  deleteLine(systemId: string): Promise<void> {
    throw new Error("Method not implemented.");
  }
  getLineById(systemId: string): Promise<Line> {
    throw new Error("Method not implemented.");
  }
  getAllLines(): Promise<Line[]> {
    throw new Error("Method not implemented.");
  }
}
