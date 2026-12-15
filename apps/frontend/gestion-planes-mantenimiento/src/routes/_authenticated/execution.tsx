import { Outlet, createFileRoute } from "@tanstack/react-router";
import { PermissionGate } from "#/shared/layout/PermissionGate";

export const Route = createFileRoute("/_authenticated/execution")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="execution.view">
      <Outlet />
    </PermissionGate>
  );
}
