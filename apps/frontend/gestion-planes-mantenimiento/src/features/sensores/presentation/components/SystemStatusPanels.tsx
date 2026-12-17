/**
 * Paneles de estado operativo: detalle del sistema seleccionado con cambio de estado para roles autorizados y lista de estados de los sistemas de la línea.
 */

import { Database } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import {
  RAW_SYSTEM_STATUSES,
  RAW_SYSTEM_STATUS_LABELS,
  type RawSystemStatus,
  type SystemOperationalStatus,
} from "../../domain/entities/sensorReading";
import { useReadingsDispatch, useReadingsState } from "../state/readingsContext";
import { STATUS_TONES } from "../utils/readingLabels";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

interface SystemStatusPanelProps {
  selectedSystem: { name: string; lineName: string } | undefined;
  isPending: boolean;
  isError: boolean;
  data: SystemOperationalStatus | undefined;
  onRetry: () => void;
  canManage: boolean;
  isUpdating: boolean;
  onUpdateStatus: () => void;
}

/** Estado operativo del sistema seleccionado, con edición para roles autorizados. */
export function SystemStatusPanel({
  selectedSystem,
  isPending,
  isError,
  data,
  onRetry,
  canManage,
  isUpdating,
  onUpdateStatus,
}: SystemStatusPanelProps) {
  const { statusDraft } = useReadingsState();
  const dispatch = useReadingsDispatch();

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Estado operativo</h2>
          <p className={sharedStyles.panelSubtitle}>
            Estado actual del sistema seleccionado.
          </p>
        </div>
        <Database size={17} aria-hidden="true" />
      </div>
      <div className={sharedStyles.panelBody}>
        {isPending ? (
          <LoadingState label="Consultando estado…" />
        ) : isError ? (
          <ErrorState
            message="No fue posible consultar el estado del sistema."
            onRetry={onRetry}
          />
        ) : data ? (
          <div className={styles.statusDetail}>
            <div>
              <span className={styles.statusLabel}>Sistema</span>
              <strong>{selectedSystem?.name ?? data.idSystem}</strong>
              <small>{selectedSystem?.lineName ?? "Sin línea"}</small>
            </div>
            <div>
              <span className={styles.statusLabel}>Estado actual</span>
              <Badge tone={STATUS_TONES[data.operationalStatus]} dot>
                {RAW_SYSTEM_STATUS_LABELS[data.operationalStatus]}
              </Badge>
              <small>
                Actualizado {formatDateTime(data.statusDate)} · origen{" "}
                {data.source}
              </small>
            </div>
            {canManage ? (
              <div className={styles.statusForm}>
                <select
                  className="select"
                  aria-label="Nuevo estado operativo"
                  value={statusDraft}
                  onChange={(event) =>
                    dispatch({
                      type: "statusDraft/changed",
                      status: event.target.value as RawSystemStatus,
                    })
                  }
                >
                  {RAW_SYSTEM_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {RAW_SYSTEM_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <Button
                  variant="subtle"
                  size="small"
                  disabled={isUpdating || statusDraft === data.operationalStatus}
                  onClick={onUpdateStatus}
                >
                  {isUpdating ? "Actualizando…" : "Cambiar estado"}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

interface LineSystemsStatusPanelProps {
  items: SystemOperationalStatus[] | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  systems: Array<{ id: string; name: string; lineName: string }>;
}

/** Lista de estados operativos de todos los sistemas de la línea seleccionada. */
export function LineSystemsStatusPanel({
  items,
  isPending,
  isError,
  onRetry,
  systems,
}: LineSystemsStatusPanelProps) {
  const { systemId } = useReadingsState();
  const dispatch = useReadingsDispatch();

  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>
            Estado de sistemas de la línea
          </h2>
          <p className={sharedStyles.panelSubtitle}>
            Consulta compatible por línea; selecciona un sistema para cambiar
            el detalle.
          </p>
        </div>
        <Badge tone="neutral">{items?.length ?? 0} sistemas</Badge>
      </div>
      <div className={sharedStyles.panelBody}>
        {isPending ? (
          <LoadingState label="Cargando estado de la línea…" />
        ) : isError ? (
          <ErrorState
            message="No fue posible cargar el estado de los sistemas."
            onRetry={onRetry}
          />
        ) : (
          <ul className={styles.statusList}>
            {(items ?? []).map((item) => {
              const systemItem = systems.find(
                (system) => system.id === item.idSystem,
              );
              return (
                <li key={item.idSystem}>
                  <button
                    type="button"
                    className={[
                      styles.statusButton,
                      item.idSystem === systemId
                        ? styles.statusButtonActive
                        : undefined,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() =>
                      dispatch({
                        type: "system/selected",
                        systemId: item.idSystem,
                      })
                    }
                  >
                    <span>
                      <strong>{systemItem?.name ?? item.idSystem}</strong>
                      <small>{systemItem?.lineName ?? ""}</small>
                    </span>
                    <Badge tone={STATUS_TONES[item.operationalStatus]} dot>
                      {RAW_SYSTEM_STATUS_LABELS[item.operationalStatus]}
                    </Badge>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
