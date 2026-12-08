import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/operators")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="operators.view">
      <div>Hello "/_authenticated/operators"!</div>;
    </PermissionGate>
  );
}
