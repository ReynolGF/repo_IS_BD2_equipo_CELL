/**
 * Envoltorio de ruta que valida el parámetro `planId` con `planIdSchema` antes de montar `PlanDetailPage`; si es inválido muestra un estado vacío con enlace al listado.
 */

import { Link, useParams } from "@tanstack/react-router";
import { Button } from "#/shared/components/Button";
import { EmptyState } from "#/shared/components/EmptyState";
import sharedStyles from "#/shared/styles/components.module.css";
import { planIdSchema } from "../../application/schemas/plan.schemas";
import { PlanDetailPage } from "./PlanDetailPage";

/**
 * Página de ruta `/plans/$planId`.
 *
 * @returns `PlanDetailPage` si `planId` es un entero positivo válido o un `EmptyState` "Plan no encontrado".
 */
export function PlanDetailRoutePage() {
  const { planId } = useParams({ from: "/_authenticated/plans/$planId" });
  const parsedPlanId = planIdSchema.safeParse(planId);

  if (parsedPlanId.success) {
    return <PlanDetailPage planId={parsedPlanId.data} />;
  }

  return (
    <div className={sharedStyles.page}>
      <div className={sharedStyles.panel}>
        <EmptyState
          title="Plan no encontrado"
          description="El identificador del plan no es válido. Vuelve al listado para seleccionar un plan."
          action={
            <Link
              to="/plans"
              search={{ view: "board", q: "", status: "", line: "" }}
            >
              <Button variant="secondary">Volver a planes</Button>
            </Link>
          }
        />
      </div>
    </div>
  );
}
