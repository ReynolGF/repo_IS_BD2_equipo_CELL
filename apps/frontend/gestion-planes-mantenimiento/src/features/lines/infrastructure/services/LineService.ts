import { HttpClient } from "#/shared/http/httpClient";
import type { Line } from "../../domain/models/Line";
import type { CreateLineCommand } from "../../domain/repositories/CreateLineCommand";
import type { LineRepository } from "../../domain/repositories/LineRepository";
import type { UpdateLineCommand } from "../../domain/repositories/UpdateLineCommand";
import type { LineAPI } from "../mappers/LineAPI";

const httpClient = new HttpClient();

export class LineService implements LineRepository {
  async createLine(line: CreateLineCommand): Promise<Line> {
    return await httpClient.post<LineAPI>("/lines", line);
  }
  async updateLine(line: UpdateLineCommand): Promise<Line> {
    return await httpClient.put<LineAPI>("/lines", line);
  }
  async deleteLine(lineId: string): Promise<void> {
    await httpClient.delete(`/lines/${lineId}`);
  }
  async getLineById(lineId: string): Promise<Line> {
    return await httpClient.get<LineAPI>(`/lines/${lineId}`);
  }
  async getAllLines(): Promise<Line[]> {
    return await httpClient.get<LineAPI[]>("/lines");
  }
}
