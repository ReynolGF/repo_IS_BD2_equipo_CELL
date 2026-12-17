/**
 * Cuatro tarjetas de indicadores del panel: planes en curso, cumplimiento, equipos fuera de operación normal y reinspecciones pendientes.
 */

import { ClipboardList, RotateCcw, ShieldCheck, TriangleAlert } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import type { DashboardSummary } from "../../domain/models/DashboardSummary";
import styles from "../styles/dashboard.module.css";

/**
 * Rejilla de KPIs.
 *
 * @param props - `summary`.
 * @returns Tarjetas con tono condicional según los valores (cumplimiento >= 80, alertas, reinspecciones).
 */
export function DashboardKpiGrid({ summary }: { summary: DashboardSummary }) {
  return (
    <div className={styles.kpiGrid}>
      <div className={styles.kpiCard}>
        <div className={styles.kpiTop}>
          <span className={styles.kpiIcon}>
            <ClipboardList size={18} aria-hidden="true" />
          </span>
          <Badge tone="primary">Ciclo activo</Badge>
        </div>
        <strong>{summary.activePlans}</strong>
        <span className={styles.kpiLabel}>Planes en curso</span>
        <p>
          {summary.inExecution} en ejecución · {summary.pendingReview} por
          revisar
        </p>
      </div>

      <div className={styles.kpiCard}>
        <div className={styles.kpiTop}>
          <span className={`${styles.kpiIcon} ${styles.kpiIconSuccess}`}>
            <ShieldCheck size={18} aria-hidden="true" />
          </span>
          <Badge tone={summary.compliance >= 80 ? "success" : "warning"}>
            {summary.compliance >= 80 ? "Estable" : "Atención"}
          </Badge>
        </div>
        <strong>{summary.compliance}%</strong>
        <span className={styles.kpiLabel}>Cumplimiento de tareas</span>
        <p>Intervenciones cumplidas / intervenciones registradas</p>
      </div>

      <div className={styles.kpiCard}>
        <div className={styles.kpiTop}>
          <span className={`${styles.kpiIcon} ${styles.kpiIconDanger}`}>
            <TriangleAlert size={18} aria-hidden="true" />
          </span>
          <Badge tone={summary.equipmentAtRisk > 0 ? "danger" : "success"}>
            {summary.equipmentAtRisk > 0 ? "Revisar" : "Sin alertas"}
          </Badge>
        </div>
        <strong>{summary.equipmentAtRisk}</strong>
        <span className={styles.kpiLabel}>
          Equipos fuera de operación normal
        </span>
        <p>{summary.totalEquipment} equipos monitoreados en tus líneas</p>
      </div>

      <div className={styles.kpiCard}>
        <div className={styles.kpiTop}>
          <span className={`${styles.kpiIcon} ${styles.kpiIconWarning}`}>
            <RotateCcw size={18} aria-hidden="true" />
          </span>
          <Badge tone={summary.openReinspections > 0 ? "warning" : "neutral"}>
            {summary.openReinspections > 0 ? "Abiertas" : "Al día"}
          </Badge>
        </div>
        <strong>{summary.openReinspections}</strong>
        <span className={styles.kpiLabel}>Reinspecciones pendientes</span>
        <p>Reinspecciones en estado pendiente</p>
      </div>
    </div>
  );
}
