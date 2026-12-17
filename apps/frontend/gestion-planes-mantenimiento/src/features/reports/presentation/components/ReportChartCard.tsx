/**
 * Tarjeta reutilizable para envolver un gráfico de reporte con título, subtítulo y acción.
 */

import type { ReactNode } from "react";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/reports.module.css";

interface ReportChartCardProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}

/**
 * Contenedor de gráfico.
 *
 * @param props - `title`, `subtitle?`, `action?` y `children`.
 */
export function ReportChartCard({
  title,
  subtitle,
  action,
  children,
}: ReportChartCardProps) {
  return (
    <section className={sharedStyles.card}>
      <header className={sharedStyles.cardHeader}>
        <div>
          <h2 className={sharedStyles.cardTitle}>{title}</h2>
          {subtitle ? (
            <p className={sharedStyles.cardSubtitle}>{subtitle}</p>
          ) : null}
        </div>
        {action}
      </header>
      <div className={sharedStyles.cardBody}>
        <div className={styles.chartBody}>{children}</div>
      </div>
    </section>
  );
}
