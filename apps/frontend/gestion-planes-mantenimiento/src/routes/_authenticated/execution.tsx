import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/execution")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="execution.view">
      <div>Hello "/_authenticated/execution"!</div>;
    </PermissionGate>
  );
}
