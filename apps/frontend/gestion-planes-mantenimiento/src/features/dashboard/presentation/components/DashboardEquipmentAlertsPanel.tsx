/**
 * Panel de equipos en riesgo o detenidos con enlace a sistemas y apertura del detalle del equipo.
 */

import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { EquipmentStatusBadge } from "#/shared/components/DomainBadge";
import sharedStyles from "#/shared/styles/components.module.css";
import { formatRelative } from "#/shared/utils/formatRelative";
import type { DashboardEquipmentAlert } from "../../domain/models/DashboardSummary";
import styles from "../styles/dashboard.module.css";

interface DashboardEquipmentAlertsPanelProps {
  alerts: DashboardEquipmentAlert[];
  onSelectEquipment: (equipmentId: string) => void;
}

/**
 * Lista interactiva de alertas de equipos.
 *
 * @param props - `alerts` y `onSelectEquipment(id)`.
 * @returns Filas accesibles (clic/Enter/Espacio) con estado y antigüedad; mensaje vacío si todos están operativos.
 */
export function DashboardEquipmentAlertsPanel({
  alerts,
  onSelectEquipment,
}: DashboardEquipmentAlertsPanelProps) {
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Estado de equipos</h2>
          <p className={sharedStyles.panelSubtitle}>
            Lecturas y novedades recientes.
          </p>
        </div>
        <Link to="/systems" className={styles.panelLink}>
          Ver equipos <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      </div>
      <div className={sharedStyles.panelBody}>
        <ul className={styles.alertList}>
          {alerts.map((equipment) => (
            <li
              key={equipment.id}
              role="button"
              tabIndex={0}
              aria-label={`Ver detalle de ${equipment.name}`}
              className={styles.alertRowInteractive}
              onClick={() => onSelectEquipment(equipment.id)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectEquipment(equipment.id);
                }
              }}
            >
              <span
                className={[
                  styles.alertIndicator,
                  equipment.status === "stoped"
                    ? styles.alertStopped
                    : styles.alertRisk,
                ].join(" ")}
                aria-hidden="true"
              />
              <div className={styles.alertBody}>
                <strong>{equipment.name}</strong>
                <small>
                  {equipment.code
                    ? `${equipment.code} · ${equipment.lineName}`
                    : equipment.lineName}
                </small>
              </div>
              <div className={styles.alertMeta}>
                <EquipmentStatusBadge status={equipment.status} />
                <small>{formatRelative(equipment.updatedAt)}</small>
              </div>
            </li>
          ))}
          {alerts.length === 0 ? (
            <li className={styles.emptyRow}>
              Todos los equipos están operativos.
            </li>
          ) : null}
        </ul>
      </div>
    </section>
  );
}
