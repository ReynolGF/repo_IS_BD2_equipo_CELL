import type { LineRepository } from "../../domain/repositories/LineRepository";

export class DeleteLineUseCase {
  private readonly lineService: LineRepository;
  constructor(lineService: LineRepository) {
    this.lineService = lineService;
  }

  execute(lineId: string): Promise<void> {
    return this.lineService.deleteLine(lineId);
  }
}
