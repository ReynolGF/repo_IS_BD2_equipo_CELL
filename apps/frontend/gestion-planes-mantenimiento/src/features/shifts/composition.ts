/**
 * Composition root de turnos: instancia `ShiftService` con el `httpClient` global.
 */

import { httpClient } from "#/app/httpClient";
import { createShiftUseCases } from "./application/shiftUseCases";
import { ShiftService } from "./infrastructure/services/ShiftService";

/**
 * Casos de uso de turnos respaldados por `ShiftService`.
 */
export const shiftUseCases = createShiftUseCases(new ShiftService(httpClient));
