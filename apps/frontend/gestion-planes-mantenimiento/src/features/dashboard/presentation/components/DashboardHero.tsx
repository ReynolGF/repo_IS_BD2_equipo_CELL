/**
 * Bloque hero del panel con saludo, accesos rápidos según permisos, indicador de cumplimiento y mini tarjetas.
 */

import { Link } from "@tanstack/react-router";
import { Activity, ArrowRight, CalendarDays, Factory, Sparkles } from "lucide-react";
import { canReadSensors } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import type { DashboardSummary } from "../../domain/models/DashboardSummary";
import styles from "../styles/dashboard.module.css";

interface DashboardHeroProps {
  summary: DashboardSummary;
  firstName: string;
  greeting: string;
  todayLabel: string;
}

/**
 * Cabecera del panel.
 *
 * @param props - `summary`, `firstName`, `greeting` y `todayLabel`.
 * Muestra accesos a planes/ejecución y sensores según permisos y el alcance del rol (los roles sin lecturas de sensores ven el estado operativo) y un anillo SVG con `summary.compliance` (intervenciones cumplidas / registradas).
 */
export function DashboardHero({
  summary,
  firstName,
  greeting,
  todayLabel,
}: DashboardHeroProps) {
  const { hasPermission, can } = useAuthorization();
  const canViewPlans = hasPermission("plans.view");
  const canGeneratePlans = hasPermission("plans.generate");
  const canViewSensorReadings = can(canReadSensors);
  const canViewSensors = hasPermission("sensors.view");

  return (
    <section className={styles.hero}>
      <div className={styles.heroCopy}>
        <span className={styles.heroEyebrow}>
          <Sparkles size={13} aria-hidden="true" /> Panel de operación ·
          Planta Sur
        </span>
        <h1>
          {greeting}, {firstName}.
          <br />
          Tu planta, <span>en control</span>.
        </h1>
        <p>
          Planes, ejecución y señales de los equipos en una sola lectura. Lo
          que requiere tu atención está primero.
        </p>

        <div className={styles.heroActions}>
          {canGeneratePlans || canViewPlans ? (
            <Link
              to="/plans"
              search={{ view: "board", q: "", status: "", line: "" }}
              className={styles.heroPrimary}
            >
              {canGeneratePlans ? "Generar un plan" : "Revisar planes"}{" "}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : (
            <Link
              to="/execution"
              search={{ plan: "" }}
              className={styles.heroPrimary}
            >
              Ir a mis tareas <ArrowRight size={15} aria-hidden="true" />
            </Link>
          )}
          {canViewSensorReadings ? (
            <Link
              to="/sensors"
              search={{
                system: "",
                line: "",
                range: "24h",
                metric: "vibration",
              }}
              className={styles.heroSecondary}
            >
              <Activity size={15} aria-hidden="true" /> Ver sensores
            </Link>
          ) : canViewSensors ? (
            <Link to="/sensors/readings" className={styles.heroSecondary}>
              <Activity size={15} aria-hidden="true" /> Ver estado operativo
            </Link>
          ) : null}
        </div>

        <div className={styles.heroMeta}>
          <span className={styles.heroLive}>
            <span className={styles.liveDot} aria-hidden="true" /> Operación
            conectada
          </span>
          <span>
            <CalendarDays size={13} aria-hidden="true" /> {todayLabel}
          </span>
          <span>
            <Factory size={13} aria-hidden="true" /> {summary.lines.length}{" "}
            líneas visibles
          </span>
        </div>
      </div>

      <div className={styles.heroVisual}>
        <div className={styles.complianceOrb}>
          <svg
            viewBox="0 0 160 160"
            className={styles.orbSvg}
            role="img"
            aria-label={`Cumplimiento ${summary.compliance}%`}
          >
            <circle
              cx="80"
              cy="80"
              r="62"
              fill="none"
              stroke="rgba(160,190,255,0.14)"
              strokeWidth="10"
            />
            <circle
              cx="80"
              cy="80"
              r="62"
              fill="none"
              stroke="url(#heroGradient)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${(summary.compliance / 100) * 389.6} 389.6`}
              transform="rotate(-90 80 80)"
            />
            <defs>
              <linearGradient id="heroGradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#78E2EF" />
                <stop offset="100%" stopColor="#8EA6FF" />
              </linearGradient>
            </defs>
          </svg>
          <div className={styles.orbCenter}>
            <strong>{summary.compliance}%</strong>
            <span>Cumplimiento</span>
          </div>
        </div>
        <div className={styles.heroMiniCards}>
          <div>
            <span>Planes activos</span>
            <strong>{summary.activePlans}</strong>
          </div>
          <div>
            <span>Por revisar</span>
            <strong>{summary.pendingReview}</strong>
          </div>
          <div>
            <span>Equipos en atención</span>
            <strong>{summary.equipmentAtRisk}</strong>
          </div>
        </div>
      </div>
    </section>
  );
}
