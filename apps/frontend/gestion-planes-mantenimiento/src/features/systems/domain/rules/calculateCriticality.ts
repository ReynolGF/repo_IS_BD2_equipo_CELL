import type { Criticality } from "#/shared/types/domain";

/**
 * Umbrales de urgencia usados para convertir las lecturas de sensores en criticidad.
 *
 * - Temperatura: < 75 °C baja, 75–89 °C media, >= 90 °C alta.
 * - Vibración: < 4.5 mm/s baja, 4.5–7.1 mm/s media, > 7.1 mm/s alta.
 * - Presión: 500–700 kPa baja; 400–500 o 700–800 kPa media; fuera de 400–800 kPa alta.
 *
 * La criticidad final es la mayor de las tres urgencias. Son umbrales de referencia; si la
 * planta define otros, se cambian aquí sin tocar la API.
 */
const TEMPERATURE_MEDIUM = 75;
const TEMPERATURE_HIGH = 90;
const VIBRATION_MEDIUM = 4.5;
const VIBRATION_HIGH = 7.1;
const PRESSURE_MIN_NORMAL = 500;
const PRESSURE_MAX_NORMAL = 700;
const PRESSURE_MIN_MEDIUM = 400;
const PRESSURE_MAX_MEDIUM = 800;

const severityOrder: Record<Criticality, number> = {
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
export function calculateCriticality(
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
    severityOrder[current] > severityOrder[worst] ? current : worst,
  );
}

export interface SensorSnapshot {
  temperature?: number;
  vibration?: number;
  pressure?: number;
}

export interface CriticalityEvaluation {
  criticality: Criticality | null;
  note: string | null;
}

/**
 * Evalúa una lectura de los tres sensores. Si falta alguna magnitud no se inventa la
 * criticidad: se devuelve ``null`` y una nota con lo que falta.
 */
export function evaluateSensorCriticality(
  snapshot: SensorSnapshot,
): CriticalityEvaluation {
  const missing: string[] = [];
  if (snapshot.temperature === undefined) missing.push("temperatura");
  if (snapshot.vibration === undefined) missing.push("vibración");
  if (snapshot.pressure === undefined) missing.push("presión");

  if (missing.length > 0) {
    return {
      criticality: null,
      note: `Criticidad no disponible: faltan lecturas de ${missing.join(", ")}.`,
    };
  }

  return {
    criticality: calculateCriticality(
      snapshot.temperature as number,
      snapshot.vibration as number,
      snapshot.pressure as number,
    ),
    note: null,
  };
}
