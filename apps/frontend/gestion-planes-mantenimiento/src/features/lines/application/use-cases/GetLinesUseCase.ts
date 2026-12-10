import type { Line } from "../../domain/models/Line";
import type { LineRepository } from "../../domain/repositories/LineRepository";

export class GetLinesUseCase {
  private readonly lineService: LineRepository;
  constructor(lineService: LineRepository) {
    this.lineService = lineService;
  }

  execute(): Promise<Line[]> {
    return this.lineService.getAllLines();
  }
}
