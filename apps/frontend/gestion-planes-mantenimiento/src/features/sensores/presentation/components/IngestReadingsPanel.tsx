/**
 * Panel para construir un lote de lecturas (tipo, fecha/hora local y valor), agregarlas o quitarlas y enviarlo al backend; usa el contexto de lecturas.
 */

import { Plus, Trash2, Upload } from "lucide-react";
import { Button } from "#/shared/components/Button";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import { fieldError } from "#/shared/validations/validateSchema";
import {
  RAW_SENSOR_LABELS,
  RAW_SENSOR_TYPES,
  RAW_SENSOR_UNITS,
  type RawSensorType,
} from "../../domain/entities/sensorReading";
import { useReadingsDispatch, useReadingsState } from "../state/readingsContext";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

interface IngestReadingsPanelProps {
  isSubmitting: boolean;
  onAddToBatch: () => void;
  onIngest: () => void;
}

/** Formulario de borrador + lote de lecturas de prueba para POST /equipment/:id/readings. */
export function IngestReadingsPanel({
  isSubmitting,
  onAddToBatch,
  onIngest,
}: IngestReadingsPanelProps) {
  const { draftType, draftMeasuredAt, draftValue, draftErrors, batch } =
    useReadingsState();
  const dispatch = useReadingsDispatch();

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Enviar lecturas de prueba</h2>
          <p className={sharedStyles.panelSubtitle}>
            Construye un lote y envíalo a POST /equipment/:id/readings.
          </p>
        </div>
        <Upload size={17} aria-hidden="true" />
      </div>
      <div className={sharedStyles.panelBody}>
        <div className={styles.ingestForm}>
          <div className="field">
            <label className="label" htmlFor="ingest-type">
              Sensor
            </label>
            <select
              id="ingest-type"
              className="select"
              value={draftType}
              onChange={(event) =>
                dispatch({
                  type: "draft/typeChanged",
                  sensorType: event.target.value as RawSensorType,
                })
              }
            >
              {RAW_SENSOR_TYPES.map((type) => (
                <option key={type} value={type}>
                  {RAW_SENSOR_LABELS[type]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="ingest-date">
              Fecha de medición
            </label>
            <input
              id="ingest-date"
              className="input"
              type="datetime-local"
              value={draftMeasuredAt}
              onChange={(event) =>
                dispatch({
                  type: "draft/measuredAtChanged",
                  value: event.target.value,
                })
              }
              aria-invalid={Boolean(fieldError(draftErrors, "measured_at"))}
            />
            {fieldError(draftErrors, "measured_at") ? (
              <span className="errorText" role="alert">
                {fieldError(draftErrors, "measured_at")}
              </span>
            ) : null}
          </div>
          <div className="field">
            <label className="label" htmlFor="ingest-value">
              Valor ({RAW_SENSOR_UNITS[draftType]})
            </label>
            <input
              id="ingest-value"
              className="input"
              type="number"
              step="any"
              value={draftValue}
              onChange={(event) =>
                dispatch({
                  type: "draft/valueChanged",
                  value: event.target.value,
                })
              }
              aria-invalid={Boolean(fieldError(draftErrors, "value"))}
              aria-describedby={
                fieldError(draftErrors, "value")
                  ? "ingest-value-error"
                  : undefined
              }
            />
            {fieldError(draftErrors, "value") ? (
              <span id="ingest-value-error" className="errorText" role="alert">
                {fieldError(draftErrors, "value")}
              </span>
            ) : (
              <span className="hint">
                Rango plausible:{" "}
                {draftType === "temperature"
                  ? "−100 a 2000 °C"
                  : draftType === "vibration"
                    ? "0 a 500 mm/s"
                    : "0 a 100 000 kPa"}
                .
              </span>
            )}
          </div>
          <Button
            variant="secondary"
            size="small"
            icon={<Plus size={14} aria-hidden="true" />}
            onClick={onAddToBatch}
          >
            Agregar al lote
          </Button>
        </div>

        {batch.length > 0 ? (
          <div className={styles.batchList}>
            {batch.map((item, index) => (
              <div
                className={styles.batchRow}
                key={`${item.sensor_type}-${item.measured_at}-${index}`}
              >
                <span>
                  <strong>{RAW_SENSOR_LABELS[item.sensor_type]}</strong>{" "}
                  {formatNumber(item.value, 2)}{" "}
                  {RAW_SENSOR_UNITS[item.sensor_type]} ·{" "}
                  {formatDateTime(item.measured_at)}
                </span>
                <Button
                  variant="ghost"
                  size="small"
                  iconOnly
                  aria-label={`Quitar lectura ${index + 1}`}
                  icon={<Trash2 size={14} aria-hidden="true" />}
                  onClick={() =>
                    dispatch({ type: "batch/removed", index })
                  }
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="hint">
            El lote está vacío. Agrega al menos una lectura para enviarla.
          </p>
        )}

        {fieldError(draftErrors, "readings") ? (
          <p className="errorText" role="alert">
            {fieldError(draftErrors, "readings")}
          </p>
        ) : null}

        <div className={styles.ingestActions}>
          <Button
            icon={<Upload size={15} aria-hidden="true" />}
            disabled={batch.length === 0 || isSubmitting}
            onClick={onIngest}
          >
            {isSubmitting
              ? "Enviando lote…"
              : `Enviar lote (${batch.length})`}
          </Button>
          {batch.length > 0 ? (
            <Button
              variant="ghost"
              size="small"
              onClick={() => dispatch({ type: "batch/cleared" })}
              disabled={isSubmitting}
            >
              Limpiar
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
