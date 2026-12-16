import { httpClient } from "#/app/httpClient";
import { createOperatorUseCases } from "./application/operatorUseCases";
import { OperatorService } from "./infrastructure/services/OperatorService";

export const operatorUseCases = createOperatorUseCases(
  new OperatorService(httpClient),
);
