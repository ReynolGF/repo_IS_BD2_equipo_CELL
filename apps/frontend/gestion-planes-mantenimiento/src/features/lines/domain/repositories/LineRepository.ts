import type { Line } from "../models/Line";

export interface CreateLineCommand {
  name: string;
  process: string;
}

export interface UpdateLineCommand {
  id: string;
  name?: string;
  process?: string;
}

export interface LineRepository {
  createLine(line: CreateLineCommand): Promise<Line>;
  updateLine(line: UpdateLineCommand): Promise<Line>;
  deleteLine(lineId: string): Promise<void>;
  getLineById(lineId: string): Promise<Line>;
  getAllLines(): Promise<Line[]>;
}
