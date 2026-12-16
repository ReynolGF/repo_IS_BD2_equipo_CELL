/**
 * Reducer puro de la página de lecturas: filtros, paginación, tiempo real, borrador de ingesta, errores y lote de lecturas.
 */

import type {
  IngestReadingInput,
  RawSensorType,
  RawSystemStatus,
  ReadingGranularity,
} from "../../domain/entities/sensorReading";

/**
 * Valores iniciales del borrador de ingesta por tipo de sensor (`55`, `2.5`, `550`).
 */
export const DRAFT_DEFAULTS: Record<RawSensorType, string> = {
  temperature: "55",
  vibration: "2.5",
  pressure: "550",
};

/**
 * Formatea una fecha local como valor para `<input type="datetime-local">` (`YYYY-MM-DDTHH:mm`).
 *
 * @param date - Fecha a formatear (por defecto ahora).
 */
export function localDateTimeInput(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Estado completo de la página de lecturas (filtros, paginación, borrador, errores y lote).
 */
export interface ReadingsState {
  lineId: string;
  systemId: string;
  sensorType: "" | RawSensorType;
  granularity: ReadingGranularity;
  limit: number;
  offset: number;
  live: boolean;
  statusDraft: RawSystemStatus;
  draftType: RawSensorType;
  draftMeasuredAt: string;
  draftValue: string;
  draftErrors: Record<string, string>;
  batch: IngestReadingInput[];
}

/** Acciones que puede interpretar el reducer de lecturas. */
export type ReadingsAction =
  | { type: "lines/synced"; lineIds: string[] }
  | { type: "line/selected"; lineId: string }
  | { type: "systems/synced"; systemIds: string[] }
  | { type: "system/selected"; systemId: string }
  | { type: "sensorType/selected"; sensorType: "" | RawSensorType }
  | { type: "granularity/selected"; granularity: ReadingGranularity }
  | { type: "limit/selected"; limit: number }
  | { type: "offset/changed"; offset: number }
  | { type: "live/toggled"; live: boolean }
  | { type: "statusDraft/changed"; status: RawSystemStatus }
  | { type: "status/synced"; status: RawSystemStatus }
  | { type: "draft/typeChanged"; sensorType: RawSensorType }
  | { type: "draft/measuredAtChanged"; value: string }
  | { type: "draft/valueChanged"; value: string }
  | { type: "draft/errorCleared"; field: string }
  | { type: "draft/errorsSet"; errors: Record<string, string> }
  | { type: "batch/added"; reading: IngestReadingInput; measuredAt: string }
  | { type: "batch/removed"; index: number }
  | { type: "batch/cleared" };

/**
 * Crea el estado inicial de lecturas (línea/sistema vacíos, límite 50, tiempo real activo, borrador de temperatura y lote vacío).
 */
export function createInitialReadingsState(): ReadingsState {
  return {
    lineId: "",
    systemId: "",
    sensorType: "",
    granularity: "none",
    limit: 50,
    offset: 0,
    live: true,
    statusDraft: "operational",
    draftType: "temperature",
    draftMeasuredAt: localDateTimeInput(),
    draftValue: DRAFT_DEFAULTS.temperature,
    draftErrors: {},
    batch: [],
  };
}

function withoutField(
  errors: Record<string, string>,
  field: string,
): Record<string, string> {
  if (!errors[field]) return errors;
  const next = { ...errors };
  delete next[field];
  return next;
}

/**
 * Reducer de la página de lecturas: concentra todas las transiciones de estado
 * (filtros, paginación, borrador de ingesta y lote) en funciones puras.
 */
export function readingsReducer(
  state: ReadingsState,
  action: ReadingsAction,
): ReadingsState {
  switch (action.type) {
    case "lines/synced":
      if (state.lineId || action.lineIds.length === 0) return state;
      return { ...state, lineId: action.lineIds[0] };

    case "line/selected":
      if (state.lineId === action.lineId) return state;
      return { ...state, lineId: action.lineId };

    case "systems/synced": {
      if (state.systemId && action.systemIds.includes(state.systemId)) {
        return state;
      }
      const nextSystemId = action.systemIds[0] ?? "";
      if (nextSystemId === state.systemId) return state;
      return {
        ...state,
        systemId: nextSystemId,
        offset: 0,
      };
    }

    case "system/selected":
      if (state.systemId === action.systemId) return state;
      return { ...state, systemId: action.systemId, offset: 0 };

    case "sensorType/selected":
      if (state.sensorType === action.sensorType) return state;
      return { ...state, sensorType: action.sensorType, offset: 0 };

    case "granularity/selected":
      if (state.granularity === action.granularity) return state;
      return { ...state, granularity: action.granularity };

    case "limit/selected":
      if (state.limit === action.limit) return state;
      return { ...state, limit: action.limit, offset: 0 };

    case "offset/changed":
      if (state.offset === action.offset) return state;
      return { ...state, offset: action.offset };

    case "live/toggled":
      return { ...state, live: action.live };

    case "statusDraft/changed":
      return { ...state, statusDraft: action.status };

    case "status/synced":
      if (state.statusDraft === action.status) return state;
      return { ...state, statusDraft: action.status };

    case "draft/typeChanged":
      return {
        ...state,
        draftType: action.sensorType,
        draftValue: DRAFT_DEFAULTS[action.sensorType],
        draftErrors: withoutField(state.draftErrors, "value"),
      };

    case "draft/measuredAtChanged":
      return {
        ...state,
        draftMeasuredAt: action.value,
        draftErrors: withoutField(state.draftErrors, "measured_at"),
      };

    case "draft/valueChanged":
      return {
        ...state,
        draftValue: action.value,
        draftErrors: withoutField(
          withoutField(state.draftErrors, "value"),
          "readings",
        ),
      };

    case "draft/errorCleared":
      return {
        ...state,
        draftErrors: withoutField(state.draftErrors, action.field),
      };

    case "draft/errorsSet":
      return { ...state, draftErrors: action.errors };

    case "batch/added":
      return {
        ...state,
        batch: [...state.batch, action.reading],
        draftErrors: {},
        draftMeasuredAt: action.measuredAt,
      };

    case "batch/removed":
      return {
        ...state,
        batch: state.batch.filter((_, index) => index !== action.index),
      };

    case "batch/cleared":
      return { ...state, batch: [] };

    default:
      return state;
  }
}
