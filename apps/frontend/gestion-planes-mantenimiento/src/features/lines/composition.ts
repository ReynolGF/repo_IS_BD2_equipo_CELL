/**
 * Composition root de líneas: instancia `LineService` con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createLineUseCases } from "./application/lineUseCases";
import { LineService } from "./infrastructure/services/LineService";

/**
 * Casos de uso de líneas respaldados por `LineService`.
 */
export const lineUseCases = createLineUseCases(new LineService(httpClient));
