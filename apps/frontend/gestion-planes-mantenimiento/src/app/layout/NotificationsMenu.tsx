/**
 * Menú desplegable de notificaciones que resume el panel (`useDashboardSummary`): planes pendientes de revisión, equipos en riesgo o detenidos y reinspecciones abiertas.
 */

import { Link } from "@tanstack/react-router";
import {
  Bell,
  ChevronRight,
  ClipboardCheck,
  TriangleAlert,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  useDashboardSummary,
} from "#/features/dashboard/presentation/hooks/useDashboardSummary";
import { formatRelative } from "#/shared/utils/formatRelative";
import styles from "./AppShell.module.css";

/**
 * Botón y panel de notificaciones de la cabecera.
 *
 * Obtiene el resumen con `useDashboardSummary`, calcula el total de novedades y enlaza a las secciones correspondientes según permisos. Efectos secundarios: registra listeners de `mousedown` y `keydown` (Escape) mientras está abierto para cerrarlo.
 */
export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { hasPermission } = useAuthorization();
  const summary = useDashboardSummary();

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const alerts = summary.data?.equipmentAlerts.slice(0, 3) ?? [];
  const notificationCount =
    (summary.data?.pendingReview ?? 0) +
    alerts.length +
    (summary.data?.openReinspections ?? 0);

  return (
    <div className={styles.notifications} ref={containerRef}>
      <button
        type="button"
        className={styles.iconButton}
        aria-label={`Notificaciones${notificationCount ? `, ${notificationCount} nuevas` : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={18} aria-hidden="true" />
        {notificationCount > 0 ? (
          <span className={styles.notificationDot} aria-hidden="true" />
        ) : null}
      </button>

      {open ? (
        <div
          className={styles.notificationPanel}
          role="dialog"
          aria-label="Notificaciones"
        >
          <div className={styles.notificationHeader}>
            <strong>Requiere atención</strong>
            <span>{notificationCount} novedades</span>
          </div>
          <ul className={styles.notificationList}>
            {summary.data &&
            summary.data.pendingReview > 0 &&
            hasPermission("plans.view") ? (
              <li>
                <Link
                  to="/plans"
                  search={{ view: "board", q: "", status: "", line: "" }}
                  onClick={() => setOpen(false)}
                >
                  <span
                    className={`${styles.notificationIcon} ${styles.notificationWarning}`}
                  >
                    <ClipboardCheck size={15} aria-hidden="true" />
                  </span>
                  <span>
                    <strong>
                      {summary.data.pendingReview} planes por revisar
                    </strong>
                    <small>
                      El jefe de planta debe aprobar o pedir ajustes.
                    </small>
                  </span>
                </Link>
              </li>
            ) : null}
            {alerts.map((alert) => (
              <li key={alert.id}>
                <Link to="/systems" onClick={() => setOpen(false)}>
                  <span
                    className={`${styles.notificationIcon} ${styles.notificationDanger}`}
                  >
                    <TriangleAlert size={15} aria-hidden="true" />
                  </span>
                  <span>
                    <strong>{alert.name}</strong>
                    <small>
                      {alert.status === "stoped" ? "Detenido" : "En riesgo"} ·{" "}
                      {formatRelative(alert.updatedAt)}
                    </small>
                  </span>
                </Link>
              </li>
            ))}
            {summary.data && summary.data.openReinspections > 0 ? (
              <li>
                <Link
                  to="/execution"
                  search={{ plan: "" }}
                  onClick={() => setOpen(false)}
                >
                  <span
                    className={`${styles.notificationIcon} ${styles.notificationInfo}`}
                  >
                    <Wrench size={15} aria-hidden="true" />
                  </span>
                  <span>
                    <strong>
                      {summary.data.openReinspections} reinspección abierta
                    </strong>
                    <small>Revisar solicitud y apoyo técnico asignado.</small>
                  </span>
                </Link>
              </li>
            ) : null}
            {notificationCount === 0 ? (
              <li className={styles.notificationEmpty}>
                Sin novedades por ahora.
              </li>
            ) : null}
          </ul>
          <div className={styles.notificationFooter}>
            {hasPermission("reports.view") ? (
              <Link to="/reports" onClick={() => setOpen(false)}>
                Ver reportes <ChevronRight size={13} aria-hidden="true" />
              </Link>
            ) : null}
            <button type="button" onClick={() => setOpen(false)}>
              <X size={13} aria-hidden="true" /> Cerrar
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
