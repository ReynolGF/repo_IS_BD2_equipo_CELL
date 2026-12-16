/**
 * Rejilla de tarjetas de resumen (etiqueta, valor y ayuda) usada en la cabecera de cada reporte.
 */

import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

interface ReportSummaryItem {
  label: string;
  value: string;
  helper?: string;
}

/**
 * Resumen de indicadores de reporte.
 *
 * @param props - `items` con `label`, `value` y `helper?`.
 */
export function ReportSummary({ items }: { items: ReportSummaryItem[] }) {
  return (
    <div className={styles.summaryGrid}>
      {items.map((item) => (
        <div
          key={item.label}
          className={`${sharedStyles.card} ${styles.summaryCard}`}
        >
          <span className={styles.summaryLabel}>{item.label}</span>
          <strong className={styles.summaryValue}>{item.value}</strong>
          {item.helper ? (
            <span className={styles.summaryHelper}>{item.helper}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
