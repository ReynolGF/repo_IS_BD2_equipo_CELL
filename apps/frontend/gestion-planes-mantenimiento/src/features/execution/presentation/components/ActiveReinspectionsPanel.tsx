/**
 * Panel de reinspecciones abiertas de los planes visibles para jefes, técnicos y administradores, con acción para registrar resultado.
 */

import { Link } from "@tanstack/react-router";
import { ChevronRight, RotateCcw } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import type {
  ExecutionPlan,
  ExecutionReinspection,
} from "../../domain/entities/executionPlan";
import {
  canReinspectionAction,
  isReinspectionOpen,
} from "../../domain/state/executionWorkflow";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/execution.module.css";

interface ActiveReinspectionsPanelProps {
  plans: ExecutionPlan[];
  canResolveReinspection: boolean;
  onResolve: (plan: ExecutionPlan, reinspection: ExecutionReinspection) => void;
}

/**
 * Solicitudes de reinspección pendientes que requieren atención técnica.
 *
 * Cualquier técnico con permiso de resolución ve el botón (el backend comprueba que esté
 * autorizado en la línea del plan), aunque la solicitud tenga un técnico de apoyo asignado.
 */
export function ActiveReinspectionsPanel({
  plans,
  canResolveReinspection,
  onResolve,
}: ActiveReinspectionsPanelProps) {
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Reinspecciones activas</h2>
          <p className={sharedStyles.panelSubtitle}>
            Solicitudes que requieren atención técnica.
          </p>
        </div>
        <RotateCcw size={17} aria-hidden="true" />
      </div>
      <div className={sharedStyles.panelBody}>
        {plans.flatMap((plan) =>
          plan.reinspections
            .filter((reinspection) => isReinspectionOpen(reinspection.status))
            .map((reinspection) => (
              <div
                key={reinspection.id}
                className={styles.reinspectionOverview}
              >
                <div>
                  <Badge tone="warning">{reinspection.status}</Badge>
                  <strong>
                    {plan.code} · {plan.lineName}
                  </strong>
                  <p>{reinspection.reason}</p>
                  <small>
                    {formatDateTime(reinspection.createdAt)}
                    {reinspection.supportTechnicianName
                      ? ` · Apoyo: ${reinspection.supportTechnicianName}`
                      : ""}
                  </small>
                  {reinspection.result ? (
                    <small className={styles.reinspectionResult}>
                      Resultado: {reinspection.result}
                    </small>
                  ) : null}
                </div>
                <div className={styles.reinspectionActions}>
                  {canResolveReinspection &&
                  canReinspectionAction("resolve", reinspection.status) ? (
                    <Button
                      variant="subtle"
                      size="small"
                      onClick={() => onResolve(plan, reinspection)}
                    >
                      Registrar resultado
                    </Button>
                  ) : null}
                  <Link
                    to="/plans/$planId"
                    params={{ planId: plan.id }}
                    className={styles.detailLink}
                  >
                    Ver plan <ChevronRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )),
        )}
        {plans.every((plan) =>
          plan.reinspections.every(
            (reinspection) =>
              !canReinspectionAction("resolve", reinspection.status),
          ),
        ) ? (
          <p className="hint">No hay reinspecciones pendientes.</p>
        ) : null}
      </div>
    </section>
  );
}
