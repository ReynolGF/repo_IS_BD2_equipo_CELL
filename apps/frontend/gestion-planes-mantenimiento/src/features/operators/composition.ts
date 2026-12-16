/**
 * Composition root de operarios: instancia `OperatorService` con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createOperatorUseCases } from "./application/operatorUseCases";
import { OperatorService } from "./infrastructure/services/OperatorService";

/**
 * Casos de uso de operarios respaldados por `OperatorService`.
 */
export const operatorUseCases = createOperatorUseCases(
  new OperatorService(httpClient),
);
