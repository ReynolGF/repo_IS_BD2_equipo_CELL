/**
 * Panel que muestra la mezcla solicitada de tipos de tarea, la cobertura porcentual y el total pedido.
 */

import { Percent } from "lucide-react";
import { formatPercent } from "#/shared/utils/formatPercent";
import type { Plan } from "../../domain/entities/plan";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/planes.module.css";

/**
 * Panel de parámetros persistidos del plan.
 *
 * @param props - `plan`.
 * Presenta la cobertura como porcentaje (`plan.parameters.systemCoverage`).
 */
export function PlanParametersPanel({ plan }: { plan: Plan }) {
  const { parameters } = plan;
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Parámetros de generación</h2>
          <p className={sharedStyles.panelSubtitle}>
            Persistidos junto al plan.
          </p>
        </div>
        <Percent size={17} aria-hidden="true" />
      </div>
      <div className={sharedStyles.panelBody}>
        <div className={styles.mixBar}>
          <span
            className={styles.mixPreventive}
            style={{ width: `${parameters.preventiveShare}%` }}
          />
          <span
            className={styles.mixCorrective}
            style={{ width: `${parameters.correctiveShare}%` }}
          />
          <span
            className={styles.mixPredictive}
            style={{ width: `${parameters.predictiveShare}%` }}
          />
        </div>
        <ul className={styles.parameterLegend}>
          <li>
            <span className={styles.legendPreventive} aria-hidden="true" />{" "}
            Preventivo
            <strong>{formatPercent(parameters.preventiveShare)}</strong>
          </li>
          <li>
            <span className={styles.legendCorrective} aria-hidden="true" />{" "}
            Correctivo
            <strong>{formatPercent(parameters.correctiveShare)}</strong>
          </li>
          <li>
            <span className={styles.legendPredictive} aria-hidden="true" />{" "}
            Predictivo
            <strong>{formatPercent(parameters.predictiveShare)}</strong>
          </li>
          <li>
            <span className={styles.legendCoverage} aria-hidden="true" />{" "}
            Cobertura
            <strong>{formatPercent(parameters.systemCoverage)}</strong>
          </li>
          <li>
            <span className={styles.legendCoverage} aria-hidden="true" /> Total
            solicitado
            <strong>{parameters.totalTasks}</strong>
          </li>
        </ul>
      </div>
    </section>
  );
}
