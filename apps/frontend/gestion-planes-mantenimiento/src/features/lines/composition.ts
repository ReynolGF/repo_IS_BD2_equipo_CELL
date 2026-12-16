import { httpClient } from "#/app/httpClient";
import { createLineUseCases } from "./application/lineUseCases";
import { LineService } from "./infrastructure/services/LineService";

export const lineUseCases = createLineUseCases(new LineService(httpClient));
