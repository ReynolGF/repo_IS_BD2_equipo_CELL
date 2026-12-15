import { PlanDetailPage } from "#/features/plans/presentation/pages/PlanDetailPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/plans/$planId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { planId } = Route.useParams();
  return (
    <PermissionGate permission="plans.view">
      <PlanDetailPage planId={planId} />
    </PermissionGate>
  );
}
