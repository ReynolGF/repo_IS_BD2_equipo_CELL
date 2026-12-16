import { httpClient } from "#/app/httpClient";
import { createExecutionUseCases } from "./application/executionUseCases";
import { ExecutionService } from "./infrastructure/services/ExecutionService";

export const executionUseCases = createExecutionUseCases(
  new ExecutionService(httpClient),
);
