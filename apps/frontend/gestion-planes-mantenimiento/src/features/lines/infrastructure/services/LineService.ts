import { HttpClient } from "#/shared/http/httpClient";
import type { Line } from "../../domain/models/Line";
import type { CreateLineCommand } from "../../domain/repositories/CreateLineCommand";
import type { LineRepository } from "../../domain/repositories/LineRepository";
import type { UpdateLineCommand } from "../../domain/repositories/UpdateLineCommand";
import type { LineAPI } from "../mappers/LineAPI";

const httpClient = new HttpClient();

export class LineService implements LineRepository {
  async createLine(line: CreateLineCommand): Promise<Line> {
    const { data } = await httpClient.post<LineAPI>("/lines", line);
    return data;
  }
  async updateLine(line: UpdateLineCommand): Promise<Line> {
    const { data } = await httpClient.put<LineAPI>("/lines", line);
    return data;
  }
  async deleteLine(lineId: string): Promise<void> {
    await httpClient.delete(`/lines/${lineId}`);
  }
  async getLineById(lineId: string): Promise<Line> {
    const { data } = await httpClient.get<LineAPI>(`/lines/${lineId}`);
    return data;
  }
  async getAllLines(): Promise<Line[]> {
    const { data } = await httpClient.get<LineAPI[]>("/lines");
    return data;
  }
}
