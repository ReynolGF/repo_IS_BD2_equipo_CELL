/**
 * Gráficos del panel: serie de actividad de intervenciones de los últimos 7 días y anillo de distribución de planes por estado.
 */

import { Activity } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { AreaChart } from "#/shared/components/charts/AreaChart";
import { DonutChart } from "#/shared/components/charts/DonutChart";
import sharedStyles from "#/shared/styles/components.module.css";
import type { DashboardSummary } from "../../domain/models/DashboardSummary";

interface DashboardChartsProps {
  activity: DashboardSummary["activity"];
  pipeline: DashboardSummary["pipeline"];
}

/**
 * Tarjetas con `AreaChart` (actividad) y `DonutChart` (ciclo de planes).
 *
 * @param props - `activity` y `pipeline` extraídos de `DashboardSummary`.
 */
export function DashboardCharts({ activity, pipeline }: DashboardChartsProps) {
  const totalRecords = activity.reduce((sum, item) => sum + item.value, 0);

  return (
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
            <Activity size={12} aria-hidden="true" /> {totalRecords} registros
          </Badge>
        </div>
        <div className={sharedStyles.panelBody}>
          <AreaChart
            data={activity}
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
            data={pipeline}
            centerLabel="planes"
            ariaLabel="Distribución de planes por estado"
          />
        </div>
      </section>
    </div>
  );
}
