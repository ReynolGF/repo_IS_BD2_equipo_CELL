/**
 * Panel de líneas visibles con número de equipos, alertas, planes activos y cumplimiento; cada tarjeta abre el detalle de la línea.
 */

import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Factory } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { ProgressBar } from "#/shared/components/ProgressBar";
import sharedStyles from "#/shared/styles/components.module.css";
import type { DashboardLineStatus } from "../../domain/models/DashboardSummary";
import styles from "../styles/dashboard.module.css";

interface DashboardLinesPanelProps {
  lines: DashboardLineStatus[];
  onSelectLine: (lineId: string) => void;
}

/**
 * Lista de líneas con progreso de cumplimiento.
 *
 * @param props - `lines` y `onSelectLine(id)`.
 */
export function DashboardLinesPanel({
  lines,
  onSelectLine,
}: DashboardLinesPanelProps) {
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Líneas a tu cargo</h2>
          <p className={sharedStyles.panelSubtitle}>
            Cobertura y avance de los planes visibles.
          </p>
        </div>
        <Link to="/lines" className={styles.panelLink}>
          Ver líneas <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      </div>
      <div className={sharedStyles.panelBody}>
        <div className={styles.lineGrid}>
          {lines.map((line) => (
            <div
              key={line.id}
              role="button"
              tabIndex={0}
              aria-label={`Ver detalle de ${line.name}`}
              className={styles.lineCard}
              onClick={() => onSelectLine(line.id)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelectLine(line.id);
                }
              }}
            >
              <div className={styles.lineHeader}>
                <span className={styles.lineIcon}>
                  <Factory size={15} aria-hidden="true" />
                </span>
                <div>
                  <strong>{line.name}</strong>
                  <small>
                    {line.equipmentCount} equipos · {line.activePlans} planes
                  </small>
                </div>
                <Badge tone={line.atRisk > 0 ? "warning" : "success"}>
                  {line.atRisk > 0 ? `${line.atRisk} alertas` : "Estable"}
                </Badge>
              </div>
              <div className={styles.lineProgress}>
                <span>Cumplimiento</span>
                <strong>{line.compliance}%</strong>
              </div>
              <ProgressBar
                value={line.compliance}
                tone={line.compliance >= 80 ? "success" : "warning"}
                label={`Cumplimiento de ${line.name}`}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
