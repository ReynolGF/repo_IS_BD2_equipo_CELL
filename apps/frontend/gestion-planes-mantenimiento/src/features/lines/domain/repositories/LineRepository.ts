import type { Line } from "../models/Line";
import type { CreateLineCommand } from "./CreateLineCommand";
import type { UpdateLineCommand } from "./UpdateLineCommand";

export interface LineRepository {
  createLine(line: CreateLineCommand): Promise<Line>;
  updateLine(line: UpdateLineCommand): Promise<Line>;
  deleteLine(lineId: string): Promise<void>;
  getLineById(lineId: string): Promise<Line>;
  getAllLines(): Promise<Line[]>;
}
