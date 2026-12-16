/**
 * Composition root de sensores: crea `sensorUseCases` (series en vivo/históricas) y `sensorReadingUseCases` (lecturas, estadísticas y estado operativo) con sus servicios e `httpClient`.
 */

import { httpClient } from "#/app/httpClient";
import { createSensorReadingUseCases } from "./application/sensorReadingUseCases";
import { createSensorUseCases } from "./application/sensorUseCases";
import { SensorReadingService } from "./infrastructure/services/sensorReadingService";
import { SensorService } from "./infrastructure/services/sensorService";

/**
 * Casos de uso de series de sensores (`getLiveSensors`, `getSensorSeries`) respaldados por `SensorService`.
 */
export const sensorUseCases = createSensorUseCases(
  new SensorService(httpClient),
);

/**
 * Casos de uso de lecturas y estado operativo respaldados por `SensorReadingService`.
 */
export const sensorReadingUseCases = createSensorReadingUseCases(
  new SensorReadingService(httpClient),
);
