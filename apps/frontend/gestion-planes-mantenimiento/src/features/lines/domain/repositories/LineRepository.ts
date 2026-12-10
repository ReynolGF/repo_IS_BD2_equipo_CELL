import type { Line } from "../models/Line";
import type { CreateLineCommand } from "./CreateLineCommand";
import type { UpdateLineCommand } from "./UpdateLineCommand";

export interface LineRepository {
  createLine(system: CreateLineCommand): Promise<Line>;
  updateLine(system: UpdateLineCommand): Promise<Line>;
  deleteLine(systemId: string): Promise<void>;
  getLineById(systemId: string): Promise<Line>;
  getAllLines(): Promise<Line[]>;
}
