/**
 * Composition root de sistemas/equipos: instancia `SystemService` con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createSystemUseCases } from "./application/systemUseCases";
import { SystemService } from "./infrastructure/services/SystemService";

/**
 * Casos de uso de sistemas/equipos respaldados por `SystemService`.
 */
export const systemUseCases = createSystemUseCases(
  new SystemService(httpClient),
);
