import type { Line } from "../../domain/models/Line";
import type { LineRepository } from "../../domain/repositories/LineRepository";

export class GetLineUseCase {
  private readonly lineService: LineRepository;
  constructor(lineService: LineRepository) {
    this.lineService = lineService;
  }

  execute(lineId: string): Promise<Line> {
    return this.lineService.getLineById(lineId);
  }
}
