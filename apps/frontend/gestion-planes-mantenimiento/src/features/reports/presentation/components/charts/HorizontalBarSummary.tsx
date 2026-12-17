/**
 * Resumen de barras horizontales con valor numérico y descripción por fila, usado en reportes de planes y validaciones.
 */

import styles from "../../styles/report-charts.module.css";
import type { ReportBarDatum } from "./chartTypes";

interface HorizontalBarSummaryProps {
  data: ReportBarDatum[];
  ariaLabel: string;
  title?: string;
  caption?: string;
}

/**
 * Resumen horizontal usado por los reportes de planes y validaciones.
 * Conserva el valor numérico visible y una descripción textual por fila.
 */
export function HorizontalBarSummary({
  data,
  ariaLabel,
  title = "Resumen gráfico",
  caption = "Comparación según los filtros seleccionados",
}: HorizontalBarSummaryProps) {
  const max = Math.max(1, ...data.map((item) => item.value));
  const summary = data
    .map((item) => `${item.label}: ${item.value}${item.percent ? "%" : ""}`)
    .join(", ");

  return (
    <div
      className={styles.horizontalChart}
      role="img"
      aria-label={`${ariaLabel}: ${summary || "sin datos"}`}
    >
      <div className={styles.chartCaption}>
        <strong>{title}</strong>
        <span>{caption}</span>
      </div>

      {data.length > 0 ? (
        <div className={styles.horizontalRows}>
          {data.map((item) => (
            <div className={styles.horizontalRow} key={item.label}>
              <span className={styles.horizontalLabel} title={item.label}>
                {item.label}
              </span>
              <span className={styles.horizontalTrack}>
                <span
                  className={styles.horizontalFill}
                  style={{ width: `${(item.value / max) * 100}%` }}
                />
              </span>
              <span className={styles.horizontalValue}>
                {item.value}
                {item.percent ? "%" : ""}
              </span>
              {item.detail ? (
                <span className={styles.horizontalDetail}>{item.detail}</span>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.chartEmpty}>
          Sin datos para los filtros seleccionados.
        </p>
      )}
    </div>
  );
}
