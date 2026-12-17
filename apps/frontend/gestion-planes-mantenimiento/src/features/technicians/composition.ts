/**
 * Composition root de técnicos: instancia `TechnicianService` con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createTechnicianUseCases } from "./application/technicianUseCases";
import { TechnicianService } from "./infrastructure/services/TechnicianService";

/**
 * Casos de uso de técnicos respaldados por `TechnicianService`.
 */
export const technicianUseCases = createTechnicianUseCases(
  new TechnicianService(httpClient),
);
