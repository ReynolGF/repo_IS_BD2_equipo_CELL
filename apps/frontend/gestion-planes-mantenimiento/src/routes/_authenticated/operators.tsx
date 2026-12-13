import { OperatorsPage } from "#/features/operators/presentation/pages/OperatorsPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/operators")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="operators.view">
      <OperatorsPage />
    </PermissionGate>
  );
}
