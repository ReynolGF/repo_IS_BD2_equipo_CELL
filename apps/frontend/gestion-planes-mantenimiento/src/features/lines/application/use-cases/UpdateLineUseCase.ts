import type { Line } from "../../domain/models/Line";
import type { LineRepository } from "../../domain/repositories/LineRepository";
import type { UpdateLineDto } from "../dto/UpdateLineDto";

export class UpdateLineUseCase {
  private readonly lineService: LineRepository;
  constructor(lineService: LineRepository) {
    this.lineService = lineService;
  }

  execute(line: UpdateLineDto): Promise<Line> {
    return this.lineService.updateLine(line);
  }
}
