/**
 * Página `/` (Panel de operación): compone hero, KPIs, gráficos, planes prioritarios, alertas de equipos, líneas, intervenciones recientes y franja inferior a partir de `useDashboardSummary`.
 */

import { useState } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  LineDetailModal,
} from "#/features/lines/presentation/components/LineDetailModal";
import {
  SystemDetailModal,
} from "#/features/systems/presentation/components/SystemDetailModal";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { Note } from "#/shared/components/Note";
import sharedStyles from "#/shared/styles/components.module.css";
import { DashboardBottomStrip } from "../components/DashboardBottomStrip";
import { DashboardCharts } from "../components/DashboardCharts";
import {
  DashboardEquipmentAlertsPanel,
} from "../components/DashboardEquipmentAlertsPanel";
import { DashboardHero } from "../components/DashboardHero";
import { DashboardKpiGrid } from "../components/DashboardKpiGrid";
import { DashboardLinesPanel } from "../components/DashboardLinesPanel";
import { DashboardPriorityPlansPanel } from "../components/DashboardPriorityPlansPanel";
import {
  DashboardRecentInterventionsPanel,
} from "../components/DashboardRecentInterventionsPanel";
import { useDashboardGreeting } from "../hooks/useDashboardGreeting";
import { useDashboardSummary } from "../hooks/useDashboardSummary";
import styles from "../styles/dashboard.module.css";

/**
 * Página del panel.
 *
 * Gestiona los estados de carga y error, abre `SystemDetailModal` y `LineDetailModal` al pulsar alertas o líneas, y muestra una nota con la fórmula de cumplimiento y el alcance de líneas del rol.
 */
export function DashboardPage() {
  const { user } = useAuthorization();
  const summaryQuery = useDashboardSummary();
  const { greeting, todayLabel } = useDashboardGreeting();
  const [detailSystemId, setDetailSystemId] = useState<string | null>(null);
  const [detailLineId, setDetailLineId] = useState<string | null>(null);

  if (summaryQuery.isPending) {
    return (
      <div className={sharedStyles.page}>
        <LoadingState label="Preparando el panel de operación." />
      </div>
    );
  }

  const summary = summaryQuery.data;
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

  const firstName = user?.name.split(" ")[0] ?? "equipo";

  return (
    <div className={sharedStyles.page}>
      <DashboardHero
        summary={summary}
        firstName={firstName}
        greeting={greeting}
        todayLabel={todayLabel}
      />
      <DashboardKpiGrid summary={summary} />
      <DashboardCharts
        activity={summary.activity}
        pipeline={summary.pipeline}
      />

      <div className={styles.dashboardGrid}>
        <DashboardPriorityPlansPanel plans={summary.priorityPlans} />
        <DashboardEquipmentAlertsPanel
          alerts={summary.equipmentAlerts}
          onSelectEquipment={setDetailSystemId}
        />
      </div>

      <div className={styles.dashboardGrid}>
        <DashboardLinesPanel
          lines={summary.lines}
          onSelectLine={setDetailLineId}
        />
        <DashboardRecentInterventionsPanel
          interventions={summary.recentInterventions}
        />
      </div>

      <DashboardBottomStrip summary={summary} />

      <Note>
        El cumplimiento se calcula como intervenciones con resultado conforme
        sobre las intervenciones registradas; el resto de indicadores se
        derivan de los planes, líneas e intervenciones visibles para tu rol
        (admin y jefe: todas las líneas; técnico y operario: solo las de su
        alcance).
      </Note>

      <SystemDetailModal
        systemId={detailSystemId}
        onClose={() => setDetailSystemId(null)}
      />
      <LineDetailModal
        lineId={detailLineId}
        onClose={() => setDetailLineId(null)}
      />
    </div>
  );
}
