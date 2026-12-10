import { CreateLineUseCase } from "./application/use-cases/CreateLineUseCase";
import { DeleteLineUseCase } from "./application/use-cases/DeleteLineUseCase";
import { GetLinesUseCase } from "./application/use-cases/GetLinesUseCase";
import { GetLineUseCase } from "./application/use-cases/GetLineUseCase";
import { UpdateLineUseCase } from "./application/use-cases/UpdateLineUseCase";
import { LineService } from "./infrastructure/services/LineService";

const lineRepository = new LineService();

export const getLines = new GetLinesUseCase(lineRepository);
export const getLine = new GetLineUseCase(lineRepository);
export const createLine = new CreateLineUseCase(lineRepository);
export const updateLine = new UpdateLineUseCase(lineRepository);
export const deleteLine = new DeleteLineUseCase(lineRepository);
