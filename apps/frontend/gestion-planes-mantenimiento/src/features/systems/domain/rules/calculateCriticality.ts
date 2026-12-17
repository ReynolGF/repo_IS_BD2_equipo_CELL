/**
 * Regla de dominio que convierte las últimas lecturas de temperatura, vibración y presión en una criticidad (`low`/`medium`/`high`).
 */

import type { Criticality } from "#/shared/types/domain";

/**
 * Umbrales de urgencia usados para convertir las lecturas de sensores en criticidad.
 *
 * - Temperatura: < 75 °C baja, 75-89 °C media, >= 90 °C alta.
 * - Vibración: < 4.5 mm/s baja, 4.5-7.1 mm/s media, > 7.1 mm/s alta.
 * - Presión: 500-700 kPa baja; 400-500 o 700-800 kPa media; fuera de 400-800 kPa alta.
 *
 * La criticidad final es la mayor de las tres urgencias.
 */
const TEMPERATURE_MEDIUM = 75;
const TEMPERATURE_HIGH = 90;
const VIBRATION_MEDIUM = 4.5;
const VIBRATION_HIGH = 7.1;
const PRESSURE_MIN_NORMAL = 500;
const PRESSURE_MAX_NORMAL = 700;
const PRESSURE_MIN_MEDIUM = 400;
const PRESSURE_MAX_MEDIUM = 800;

const SEVERITY_ORDER: Record<Criticality, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

function temperatureCriticality(value: number): Criticality {
  if (value >= TEMPERATURE_HIGH) return "high";
  if (value >= TEMPERATURE_MEDIUM) return "medium";
  return "low";
}

function vibrationCriticality(value: number): Criticality {
  if (value > VIBRATION_HIGH) return "high";
  if (value >= VIBRATION_MEDIUM) return "medium";
  return "low";
}

function pressureCriticality(value: number): Criticality {
  if (value < PRESSURE_MIN_MEDIUM || value > PRESSURE_MAX_MEDIUM) return "high";
  if (value < PRESSURE_MIN_NORMAL || value > PRESSURE_MAX_NORMAL) return "medium";
  return "low";
}

/** Devuelve la criticidad de mayor urgencia entre las tres magnitudes. */
function calculateCriticality(
  temperature: number,
  vibration: number,
  pressure: number,
): Criticality {
  const levels = [
    temperatureCriticality(temperature),
    vibrationCriticality(vibration),
    pressureCriticality(pressure),
  ];
  return levels.reduce((worst, current) =>
    SEVERITY_ORDER[current] > SEVERITY_ORDER[worst] ? current : worst,
  );
}

/**
 * Últimas lecturas disponibles por magnitud (valores opcionales).
 */
export interface SensorSnapshot {
  temperature?: number;
  vibration?: number;
  pressure?: number;
}

/**
 * Resultado de la evaluación: criticidad (`null` si faltan magnitudes) y nota explicativa.
 */
export interface CriticalityEvaluation {
  criticality: Criticality | null;
  note: string | null;
}

const REQUIRED_METRICS = [
  { key: "temperature", label: "temperatura" },
  { key: "vibration", label: "vibración" },
  { key: "pressure", label: "presión" },
] as const;

/**
 * Evalúa una lectura de los tres sensores. Si falta alguna magnitud no se inventa la
 * criticidad: se devuelve ``null`` y una nota con lo que falta.
 */
export function evaluateSensorCriticality(
  snapshot: SensorSnapshot,
): CriticalityEvaluation {
  const missing = REQUIRED_METRICS.filter(
    ({ key }) => snapshot[key] === undefined,
  ).map(({ label }) => label);
  const { temperature, vibration, pressure } = snapshot;

  if (
    missing.length > 0 ||
    temperature === undefined ||
    vibration === undefined ||
    pressure === undefined
  ) {
    return {
      criticality: null,
      note: `Faltan lecturas de ${missing.join(", ")}.`,
    };
  }

  return {
    criticality: calculateCriticality(temperature, vibration, pressure),
    note: null,
  };
}
