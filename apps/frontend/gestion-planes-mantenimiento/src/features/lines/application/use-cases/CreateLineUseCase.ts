import type { Line } from "../../domain/models/Line";
import type { LineRepository } from "../../domain/repositories/LineRepository";
import type { CreateLineDto } from "../dto/CreateLineDto";

export class CreateLineUseCase {
  private readonly lineService: LineRepository;
  constructor(lineService: LineRepository) {
    this.lineService = lineService;
  }

  execute(line: CreateLineDto): Promise<Line> {
    return this.lineService.createLine(line);
  }
}
