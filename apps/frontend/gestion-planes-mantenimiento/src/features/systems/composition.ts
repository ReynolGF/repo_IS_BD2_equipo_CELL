import { httpClient } from "#/app/httpClient";
import { createSystemUseCases } from "./application/systemUseCases";
import { SystemService } from "./infrastructure/services/SystemService";

export const systemUseCases = createSystemUseCases(
  new SystemService(httpClient),
);
