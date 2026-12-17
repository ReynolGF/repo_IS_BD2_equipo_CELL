/**
 * Franja inferior del panel con totales de catálogo/equipos, planes por revisar y enlace a reportes.
 */

import { Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardCheck, ListChecks, Wrench } from "lucide-react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { DashboardSummary } from "../../domain/models/DashboardSummary";
import styles from "../styles/dashboard.module.css";

/**
 * Franja resumen del panel.
 *
 * @param props - `summary`.
 * @returns Totales y enlace a `/reports` solo si el rol tiene `reports.view`.
 */
export function DashboardBottomStrip({
  summary,
}: {
  summary: DashboardSummary;
}) {
  const { hasPermission } = useAuthorization();

  return (
    <div className={styles.bottomStrip}>
      {summary.totalTasks !== null ? (
        <div>
          <span>
            <ClipboardCheck size={15} aria-hidden="true" /> Catálogo
          </span>
          <strong>{formatNumber(summary.totalTasks)} tareas disponibles</strong>
        </div>
      ) : null}
      <div>
        <span>
          <Wrench size={15} aria-hidden="true" /> Equipos
        </span>
        <strong>
          {formatNumber(summary.totalEquipment)} elementos monitoreados
        </strong>
      </div>
      <div>
        <span>
          <ListChecks size={15} aria-hidden="true" /> Prioridad
        </span>
        <strong>{summary.pendingReview} planes esperan revisión</strong>
      </div>
      {hasPermission("reports.view") ? (
        <Link to="/reports" className={styles.bottomLink}>
          Abrir reportes <ArrowRight size={14} aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}
