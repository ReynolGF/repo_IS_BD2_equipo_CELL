import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  Factory,
  ListChecks,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Wrench,
} from "lucide-react";
import { useAuthorization } from "#/features/auth";
import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import {
  EquipmentStatusBadge,
  InterventionResultBadge,
} from "#/shared/components/DomainBadge";
import { AreaChart } from "#/shared/components/charts/AreaChart";
import { DonutChart } from "#/shared/components/charts/DonutChart";
import { Note } from "#/shared/components/Note";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { formatDate } from "#/shared/utils/formatDate";
import { formatNumber } from "#/shared/utils/formatNumber";
import { formatRelative } from "#/shared/utils/formatRelative";
import type { DashboardPriorityPlan } from "../../domain/models/DashboardSummary";
import { useDashboardSummary } from "../hooks/useDashboardSummary";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/dashboard.module.css";

export function DashboardPage() {
  const { user, hasPermission: can } = useAuthorization();
  const summaryQuery = useDashboardSummary();
  const summary = summaryQuery.data;

  const firstName = user?.name.split(" ")[0] ?? "equipo";
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  if (summaryQuery.isPending) {
    return (
      <div className={sharedStyles.page}>
        <LoadingState label="Preparando el panel de operación…" />
      </div>
    );
  }

  if (summaryQuery.isError || !summary) {
    return (
      <div className={sharedStyles.page}>
        <ErrorState
          message="No fue posible cargar el panel. Revisa la sesión e intenta nuevamente."
          onRetry={() => void summaryQuery.refetch()}
        />
      </div>
    );
  }
  return (
    <div className={sharedStyles.page}>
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
            {can("plans.generate") || can("plans.view") ? (
              <Link
                to="/plans"
                search={{ view: "board", q: "", status: "", line: "" }}
                className={styles.heroPrimary}
              >
                {can("plans.generate") ? "Generar un plan" : "Revisar planes"}{" "}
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
          </div>

          <div className={styles.heroMeta}>
            <span className={styles.heroLive}>
              <span className={styles.liveDot} aria-hidden="true" /> Operación
              conectada
            </span>
            <span>
              <CalendarDays size={13} aria-hidden="true" />{" "}
              {formatDate(new Date())}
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
              aria-label={`Cumplimiento demostrativo ${summary.compliance}%`}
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
              <span>Cumplimiento demo</span>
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
          <p>Cálculo demostrativo sobre planes finales</p>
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
          <p>Solicitudes virtuales asociadas a planes</p>
        </div>
      </div>

      <div className={sharedStyles.chartGrid}>
        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>
                Actividad de intervenciones
              </h2>
              <p className={sharedStyles.panelSubtitle}>
                Registros de los últimos 7 días en tus líneas.
              </p>
            </div>
            <Badge tone="neutral">
              <Activity size={12} aria-hidden="true" />{" "}
              {summary.activity.reduce((sum, item) => sum + item.value, 0)}{" "}
              registros
            </Badge>
          </div>
          <div className={sharedStyles.panelBody}>
            <AreaChart
              data={summary.activity}
              ariaLabel="Intervenciones registradas en los últimos siete días"
              height={280}
            />
          </div>
        </section>

        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>Ciclo de planes</h2>
              <p className={sharedStyles.panelSubtitle}>
                Distribución por estado actual.
              </p>
            </div>
          </div>
          <div className={sharedStyles.panelBody}>
            <DonutChart
              data={summary.pipeline}
              centerLabel="planes"
              ariaLabel="Distribución de planes por estado"
            />
          </div>
        </section>
      </div>

      <div className={styles.dashboardGrid}>
        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>
                Planes que requieren atención
              </h2>
              <p className={sharedStyles.panelSubtitle}>
                Revisión, asignación o ejecución en curso.
              </p>
            </div>
            <Link
              to="/plans"
              search={{ view: "board", q: "", status: "", line: "" }}
              className={styles.panelLink}
              data-print-hide
            >
              Ver todos <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          <div className={sharedStyles.panelBody}>
            <ul className={styles.planList}>
              {summary.priorityPlans.map((plan) => (
                <li key={plan.id}>
                  {can("plans.view") ? (
                    <Link
                      to="/plans/$planId"
                      params={{ planId: plan.id }}
                      className={styles.planRow}
                    >
                      <PlanRowContent plan={plan} />
                    </Link>
                  ) : (
                    <Link
                      to="/execution"
                      search={{ plan: plan.id }}
                      className={styles.planRow}
                    >
                      <PlanRowContent plan={plan} />
                    </Link>
                  )}
                </li>
              ))}
              {summary.priorityPlans.length === 0 ? (
                <li className={styles.emptyRow}>
                  No hay planes pendientes de atención.
                </li>
              ) : null}
            </ul>
          </div>
        </section>

        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>Estado de equipos</h2>
              <p className={sharedStyles.panelSubtitle}>
                Lecturas y novedades recientes.
              </p>
            </div>
            <Link to="/systems" className={styles.panelLink} data-print-hide>
              Ver equipos <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          <div className={sharedStyles.panelBody}>
            <ul className={styles.alertList}>
              {summary.equipmentAlerts.map((equipment) => (
                <li key={equipment.id}>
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
              {summary.equipmentAlerts.length === 0 ? (
                <li className={styles.emptyRow}>
                  Todos los equipos están operativos.
                </li>
              ) : null}
            </ul>
          </div>
        </section>
      </div>

      <div className={styles.dashboardGrid}>
        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>Líneas a tu cargo</h2>
              <p className={sharedStyles.panelSubtitle}>
                Cobertura y avance de los planes visibles.
              </p>
            </div>
            <Link to="/lines" className={styles.panelLink} data-print-hide>
              Ver líneas <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          <div className={sharedStyles.panelBody}>
            <div className={styles.lineGrid}>
              {summary.lines.map((line) => (
                <div key={line.id} className={styles.lineCard}>
                  <div className={styles.lineHeader}>
                    <span className={styles.lineIcon}>
                      <Factory size={15} aria-hidden="true" />
                    </span>
                    <div>
                      <strong>{line.name}</strong>
                      <small>
                        {line.equipmentCount} equipos · {line.activePlans}{" "}
                        planes
                      </small>
                    </div>
                    <Badge tone={line.atRisk > 0 ? "warning" : "success"}>
                      {line.atRisk > 0 ? `${line.atRisk} alertas` : "Estable"}
                    </Badge>
                  </div>
                  <div className={styles.lineProgress}>
                    <span>Cumplimiento demo</span>
                    <strong>
                      {line.compliance === null
                        ? "Sin datos"
                        : `${line.compliance}%`}
                    </strong>
                  </div>
                  <ProgressBar
                    value={line.compliance ?? 0}
                    tone={(line.compliance ?? 0) >= 80 ? "success" : "warning"}
                    label={`Cumplimiento de ${line.name}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>Actividad reciente</h2>
              <p className={sharedStyles.panelSubtitle}>
                Últimas intervenciones registradas.
              </p>
            </div>
          </div>
          <div className={sharedStyles.panelBody}>
            <ul className={styles.activityList}>
              {summary.recentInterventions.map((intervention) => (
                <li key={intervention.id}>
                  <Avatar name={intervention.operatorName} soft size={32} />
                  <div className={styles.activityBody}>
                    <strong>{intervention.taskTitle}</strong>
                    <small>
                      {intervention.operatorName} · {intervention.planCode}
                    </small>
                  </div>
                  <div className={styles.activityMeta}>
                    <InterventionResultBadge result={intervention.result} />
                    <small>{formatRelative(intervention.createdAt)}</small>
                  </div>
                </li>
              ))}
              {summary.recentInterventions.length === 0 ? (
                <li className={styles.emptyRow}>
                  Aún no hay intervenciones recientes.
                </li>
              ) : null}
            </ul>
          </div>
        </section>
      </div>

      <div className={styles.bottomStrip}>
        <div>
          <span>
            <ClipboardCheck size={15} aria-hidden="true" /> Catálogo
          </span>
          <strong>
            {summary.totalTasks === null
              ? "No disponible para tu rol"
              : `${formatNumber(summary.totalTasks)} tareas disponibles`}
          </strong>
        </div>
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
        <Link to="/reports" className={styles.bottomLink} data-print-hide>
          Abrir reportes <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <Note>
        Los indicadores de cumplimiento y la distribución del ciclo de planes
        son demostrativos. Las fórmulas oficiales, la categoría del tablero y
        los estados del ciclo deben validarse con el dominio antes de usarse
        como cifras de gestión.
      </Note>
    </div>
  );
}

function PlanRowContent({ plan }: { plan: DashboardPriorityPlan }) {
  return (
    <>
      <span className={styles.planCode}>{plan.code}</span>
      <div className={styles.planInfo}>
        <strong>{plan.lineName}</strong>
        <small>
          {plan.tasksCount} tareas · {plan.createdByName}
        </small>
      </div>
      <div className={styles.planProgress}>
        <ProgressBar value={plan.progress} label={`Avance de ${plan.code}`} />
        <span>{plan.progress}%</span>
      </div>
      <Badge tone={plan.statusTone}>{plan.statusLabel}</Badge>
      <ArrowRight size={14} className={styles.planArrow} aria-hidden="true" />
    </>
  );
}
