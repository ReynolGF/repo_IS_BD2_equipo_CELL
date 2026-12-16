/**
 * Composition root de ejecución: instancia `ExecutionService` con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createExecutionUseCases } from "./application/executionUseCases";
import { ExecutionService } from "./infrastructure/services/ExecutionService";

/**
 * Casos de uso de ejecución respaldados por `ExecutionService`.
 */
export const executionUseCases = createExecutionUseCases(
  new ExecutionService(httpClient),
);
