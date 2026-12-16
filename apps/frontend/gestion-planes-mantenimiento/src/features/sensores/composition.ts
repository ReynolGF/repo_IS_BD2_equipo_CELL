import { httpClient } from "#/app/httpClient";
import { createSensorReadingUseCases } from "./application/sensorReadingUseCases";
import { createSensorUseCases } from "./application/sensorUseCases";
import { SensorReadingService } from "./infrastructure/services/sensorReadingService";
import { SensorService } from "./infrastructure/services/sensorService";

export const sensorUseCases = createSensorUseCases(
  new SensorService(httpClient),
);

export const sensorReadingUseCases = createSensorReadingUseCases(
  new SensorReadingService(httpClient),
);
