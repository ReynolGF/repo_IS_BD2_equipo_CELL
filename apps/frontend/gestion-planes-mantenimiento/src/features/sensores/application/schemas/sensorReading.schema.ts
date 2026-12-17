/**
 * Esquemas Zod para ingesta de lecturas (rangos plausibles y fecha no futura), consultas de lecturas rechazadas/estadísticas, periodo válido y cambio de estado operativo.
 */

import { z } from "zod";
import { positiveIntString } from "#/shared/validations/common.schemas";

const SENSOR_VALUE_RANGES = {
  temperature: { min: -100, max: 2000, unit: "°C" },
  vibration: { min: 0, max: 500, unit: "mm/s" },
  pressure: { min: 0, max: 100000, unit: "kPa" },
} as const;

const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

const rawSensorTypeSchema = z.enum(
  ["temperature", "vibration", "pressure"],
  { message: "Selecciona un tipo de sensor válido." },
);

const rawSystemStatusSchema = z.enum(
  ["operational", "under_maintenance", "faulty", "stopped"],
  { message: "Selecciona un estado operativo válido." },
);

const readingGranularitySchema = z.enum(["none", "hour", "day"], {
  message: "La agrupación seleccionada no es válida.",
});

const measuredAtSchema = z
  .string()
  .trim()
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    "La fecha de medición no es válida.",
  )
  .refine(
    (value) => Date.parse(value) <= Date.now() + FUTURE_TOLERANCE_MS,
    "La fecha de medición no puede estar en el futuro.",
  );

/**
 * Esquema de una lectura: tipo de sensor, fecha ISO válida (≤ 5 min en el futuro) y valor finito dentro del rango plausible por sensor.
 */
export const ingestReadingSchema = z
  .object({
    sensor_type: rawSensorTypeSchema,
    measured_at: measuredAtSchema,
    value: z
      .number({ message: "El valor debe ser un número." })
      .finite("El valor debe ser un número finito."),
  })
  .strict()
  .superRefine((item, ctx) => {
    const range = SENSOR_VALUE_RANGES[item.sensor_type];
    if (item.value < range.min || item.value > range.max) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: `Valor fuera del rango plausible (${range.min} a ${range.max} ${range.unit}).`,
      });
    }
  });

/**
 * Esquema de un lote de 1 a 1000 lecturas (`{ readings }`).
 */
export const ingestReadingsBatchSchema = z
  .object({
    readings: z
      .array(ingestReadingSchema)
      .min(1, "Agrega al menos una lectura al lote.")
      .max(1000, "El lote admite como máximo 1000 lecturas."),
  })
  .strict();

/**
 * Esquema de entrada de ingesta con `systemId` y lote de 1 a 1000 lecturas.
 */
export const ingestReadingsInputSchema = z
  .object({
    systemId: positiveIntString("Selecciona un sistema válido."),
    readings: z
      .array(ingestReadingSchema)
      .min(1, "Agrega al menos una lectura al lote.")
      .max(1000, "El lote admite como máximo 1000 lecturas."),
  })
  .strict();

/**
 * Esquema Zod de identificador positivo de sistema serializado como texto.
 */
export const systemIdSchema = positiveIntString(
  "El sistema seleccionado no es válido.",
);

/**
 * Esquema de cambio de estado operativo (`systemId`, `status`).
 */
export const statusUpdateSchema = z
  .object({
    systemId: systemIdSchema,
    status: rawSystemStatusSchema,
  })
  .strict();

const isoDateWithTimezone = z
  .string()
  .trim()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/,
    "La fecha debe estar en formato ISO 8601 con zona horaria.",
  )
  .refine(
    (value) => !Number.isNaN(Date.parse(value)),
    "La fecha del período no es válida.",
  );

function validPeriod(
  value: { dateFrom?: string; dateTo?: string },
  ctx: z.RefinementCtx,
): void {
  if (
    value.dateFrom &&
    value.dateTo &&
    Date.parse(value.dateFrom) > Date.parse(value.dateTo)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["dateFrom"],
      message: "La fecha inicial no puede ser posterior a la final.",
    });
  }
}

/**
 * Esquema de consulta de lecturas del sistema (tipo, rango de fechas con zona horaria, `limit` 1-1000, `offset` ≥ 0 y fecha inicial ≤ final).
 */
export const systemReadingsQuerySchema = z
  .object({
    sensorType: rawSensorTypeSchema.optional(),
    dateFrom: isoDateWithTimezone.optional(),
    dateTo: isoDateWithTimezone.optional(),
    limit: z
      .number()
      .int()
      .min(1, "El límite mínimo es 1.")
      .max(1000, "El límite máximo es 1000.")
      .optional(),
    offset: z.number().int().min(0, "El desplazamiento no puede ser negativo.").optional(),
  })
  .strict()
  .superRefine(validPeriod);

/**
 * Esquema de paginación de lecturas rechazadas.
 */
export const rejectedReadingsQuerySchema = z
  .object({
    limit: z.number().int().min(1).max(1000).optional(),
    offset: z.number().int().min(0).optional(),
  })
  .strict();

/**
 * Esquema de estadísticas (tipo, fechas y granularidad `none`/`hour`/`day`).
 */
export const readingStatsQuerySchema = z
  .object({
    sensorType: rawSensorTypeSchema.optional(),
    dateFrom: isoDateWithTimezone.optional(),
    dateTo: isoDateWithTimezone.optional(),
    granularity: readingGranularitySchema.optional(),
  })
  .strict()
  .superRefine(validPeriod);
