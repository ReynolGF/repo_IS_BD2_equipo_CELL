/**
 * Panel con las últimas intervenciones registradas, su operario, plan y resultado.
 */

import { Avatar } from "#/shared/components/Avatar";
import { InterventionResultBadge } from "#/shared/components/DomainBadge";
import sharedStyles from "#/shared/styles/components.module.css";
import { formatRelative } from "#/shared/utils/formatRelative";
import type { DashboardIntervention } from "../../domain/models/DashboardSummary";
import styles from "../styles/dashboard.module.css";

/**
 * Lista de intervenciones recientes.
 *
 * @param props - `interventions`.
 */
export function DashboardRecentInterventionsPanel({
  interventions,
}: {
  interventions: DashboardIntervention[];
}) {
  return (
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
          {interventions.map((intervention) => (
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
          {interventions.length === 0 ? (
            <li className={styles.emptyRow}>
              Aún no hay intervenciones recientes.
            </li>
          ) : null}
        </ul>
      </div>
    </section>
  );
}
