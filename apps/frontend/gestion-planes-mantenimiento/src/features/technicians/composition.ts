import { httpClient } from "#/app/httpClient";
import { createTechnicianUseCases } from "./application/technicianUseCases";
import { TechnicianService } from "./infrastructure/services/TechnicianService";

export const technicianUseCases = createTechnicianUseCases(
  new TechnicianService(httpClient),
);
