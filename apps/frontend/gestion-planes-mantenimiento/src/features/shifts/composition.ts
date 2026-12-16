import { httpClient } from "#/app/httpClient";
import { createShiftUseCases } from "./application/shiftUseCases";
import { ShiftService } from "./infrastructure/services/ShiftService";

export const shiftUseCases = createShiftUseCases(new ShiftService(httpClient));
