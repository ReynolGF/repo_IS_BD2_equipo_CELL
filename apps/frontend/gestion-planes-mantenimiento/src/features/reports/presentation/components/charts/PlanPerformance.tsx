/**
 * Tarjetas de desempeño por plan con estado, metadatos, motivos de desequilibrio, gráfico por sistema y pasteles de distribución por tipo y por sistema.
 */

import { PlanStatusBadge } from "#/shared/components/DomainBadge";
import { formatDate } from "#/shared/utils/formatDate";
import { ReportPieChart } from "./ReportPieChart";
import { SystemSeverityChart } from "./SystemSeverityChart";
import type { PlanPerformanceDatum } from "./chartTypes";
import styles from "../../styles/report-charts.module.css";

interface PlanPerformanceProps {
  plans: PlanPerformanceDatum[];
}

/**
 * Tarjetas de desempeño por plan.
 *
 * Cada tarjeta resume la línea, el estado, las tareas por sistema y
 * criticidad, el total y dos distribuciones porcentuales.
 */
export function PlanPerformance({ plans }: PlanPerformanceProps) {
  if (plans.length === 0) {
    return (
      <p className={styles.chartEmpty}>
        No hay planes con tareas para los filtros seleccionados.
      </p>
    );
  }

  return (
    <div className={styles.planPerformanceList}>
      {plans.map((plan) => (
        <article className={styles.planPerformance} key={plan.id}>
          <header className={styles.planPerformanceHead}>
            <div className={styles.planPerformanceHeading}>
              <span className={styles.planPerformanceLine}>
                {plan.lineName}
              </span>
              <h3>
                <strong className={styles.planId}>{plan.code}</strong>
                {plan.name ? <span>{plan.name}</span> : null}
              </h3>
            </div>
            <PlanStatusBadge status={plan.status} />
          </header>

          <div className={styles.planPerformanceMeta}>
            {plan.createdByName ? (
              <span>Creador: {plan.createdByName}</span>
            ) : null}
            {plan.createdAt ? (
              <span>Creación: {formatDate(plan.createdAt)}</span>
            ) : null}
            {plan.systemsCovered !== null ||
            plan.systemsCoverageRequested !== null ? (
              <span>
                Sistemas cubiertos: {plan.systemsCovered ?? "—"} /{" "}
                {plan.systemsCoverageRequested ?? "—"} solicitados
              </span>
            ) : null}
          </div>

          {plan.reasons.length > 0 ? (
            <p className={styles.planReasons}>
              Motivos de desequilibrio: {plan.reasons.join("; ")}
            </p>
          ) : null}

          <SystemSeverityChart systems={plan.systems} />

          <div className={styles.planPerformanceBottom}>
            <div className={styles.planPerformanceTotal}>
              <span>Total de tareas</span>
              <strong>{plan.total}</strong>
              <small>
                {plan.systems.length} sistema
                {plan.systems.length === 1 ? "" : "s"} incluido
                {plan.systems.length === 1 ? "" : "s"}
              </small>
            </div>
            <div className={styles.planPerformancePie}>
              <span className={styles.planPerformancePieTitle}>
                Distribución por tipo
              </span>
              <ReportPieChart
                data={plan.mix}
                size={148}
                ariaLabel={`Distribución por tipo de mantenimiento del plan ${plan.code}`}
              />
            </div>
            <div className={styles.planPerformancePie}>
              <span className={styles.planPerformancePieTitle}>
                Distribución por sistema
              </span>
              <ReportPieChart
                data={plan.systemShare}
                size={148}
                ariaLabel={`Distribución de tareas por sistema del plan ${plan.code}`}
              />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
