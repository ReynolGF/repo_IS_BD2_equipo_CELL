/**
 * Barras verticales (eje 0-100 %) con la tasa de cumplimiento de cada operario para una criticidad.
 */

import { CRITICALITY_LABELS } from "#/shared/types/domain";
import type { Criticality } from "#/shared/types/domain";
import { CRITICALITY_COLORS } from "./chartTheme";
import type { OperatorComplianceDatum } from "./chartTypes";
import styles from "../../styles/report-charts.module.css";

interface OperatorComplianceChartProps {
  criticality: Criticality;
  operators: OperatorComplianceDatum[];
}

const TICKS = ["100%", "75%", "50%", "25%", "0%"];

/**
 * Barras verticales con la tasa de cumplimiento de cada operario.
 * El eje Y siempre representa 0-100%.
 */
export function OperatorComplianceChart({
  criticality,
  operators,
}: OperatorComplianceChartProps) {
  const assigned = operators.reduce(
    (sum, operator) => sum + operator.assigned,
    0,
  );
  const completed = operators.reduce(
    (sum, operator) => sum + operator.completed,
    0,
  );
  const overall = assigned > 0 ? Math.round((completed / assigned) * 100) : 0;
  const color = CRITICALITY_COLORS[criticality];
  const label = CRITICALITY_LABELS[criticality];
  const summary = operators
    .map((operator) => `${operator.name} ${operator.rate}%`)
    .join(", ");

  return (
    <figure
      className={styles.operatorChart}
      role="img"
      aria-label={`Cumplimiento de intervenciones de criticidad ${label}: ${overall}%. ${summary || "sin operarios"}`}
    >
      <figcaption className={styles.operatorCaption}>
        <span
          className={styles.severityDot}
          style={{ background: color }}
          aria-hidden="true"
        />
        <strong>Intervenciones de criticidad {label.toLowerCase()}</strong>
        <span className={styles.operatorSummary}>
          {completed}/{assigned} cumplidas · {overall}%
        </span>
      </figcaption>

      {operators.length > 0 ? (
        <div className={styles.operatorFrame}>
          <div className={styles.operatorYAxis} aria-hidden="true">
            {TICKS.map((tick) => (
              <span key={tick}>{tick}</span>
            ))}
          </div>
          <div className={styles.operatorPlot}>
            <div className={styles.operatorGrid} aria-hidden="true">
              {TICKS.map((tick) => (
                <i key={tick} />
              ))}
            </div>
            <div className={styles.operatorColumns}>
              {operators.map((operator) => (
                <div className={styles.operatorColumn} key={operator.name}>
                  <div className={styles.operatorBarSpace}>
                    <div
                      className={styles.operatorBar}
                      style={{
                        height: `${Math.max(
                          operator.rate ? 3 : 1,
                          operator.rate,
                        )}%`,
                        background: color,
                      }}
                      title={`${operator.name}: ${operator.rate}% (${operator.completed}/${operator.assigned})`}
                    >
                      <span className={styles.operatorValue}>
                        {operator.rate}%
                      </span>
                    </div>
                  </div>
                  <span className={styles.operatorLabel} title={operator.name}>
                    {operator.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <p className={styles.chartEmpty}>
          No hay intervenciones de criticidad {label.toLowerCase()} registradas
          en el alcance.
        </p>
      )}
    </figure>
  );
}
