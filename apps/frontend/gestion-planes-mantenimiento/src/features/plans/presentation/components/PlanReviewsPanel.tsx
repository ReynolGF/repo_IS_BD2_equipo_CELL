/**
 * Panel con el historial de revisiones del jefe de planta y un aviso cuando el plan está rechazado.
 */

import { MessageSquareText } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import type { Plan, PlanReview } from "../../domain/entities/plan";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/planes.module.css";

interface PlanReviewsPanelProps {
  reviews: PlanReview[];
  latestReview: PlanReview | undefined;
  planStatus: Plan["status"];
}

/**
 * Historial de revisiones.
 *
 * @param props - `reviews`, `latestReview` y `planStatus`.
 */
export function PlanReviewsPanel({
  reviews,
  latestReview,
  planStatus,
}: PlanReviewsPanelProps) {
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Revisión y observaciones</h2>
          <p className={sharedStyles.panelSubtitle}>
            Historial ordenado del más reciente.
          </p>
        </div>
        <MessageSquareText size={17} aria-hidden="true" />
      </div>
      <div className={sharedStyles.panelBody}>
        {reviews.length === 0 ? (
          <p className="hint">Este plan aún no tiene revisión registrada.</p>
        ) : (
          <ul className={styles.reviewTimeline}>
            {reviews.map((review) => (
              <li key={review.id}>
                <span
                  className={
                    review.decision === "aprobar"
                      ? styles.reviewDotApprove
                      : styles.reviewDotReject
                  }
                  aria-hidden="true"
                />
                <div>
                  <div className={styles.reviewLine}>
                    <strong>{review.reviewerName}</strong>
                    <Badge
                      tone={review.decision === "aprobar" ? "success" : "danger"}
                    >
                      {review.decision === "aprobar"
                        ? "Aprobó"
                        : "Pidió ajustes"}
                    </Badge>
                  </div>
                  <p>{review.observations}</p>
                  <small>{formatDateTime(review.createdAt)}</small>
                </div>
              </li>
            ))}
          </ul>
        )}

        {latestReview?.decision === "rechazar" &&
        planStatus === "rechazado" ? (
          <p className={styles.reviewCallout}>
            El plan requiere una nueva propuesta del técnico con los criterios
            indicados.
          </p>
        ) : null}
      </div>
    </section>
  );
}
