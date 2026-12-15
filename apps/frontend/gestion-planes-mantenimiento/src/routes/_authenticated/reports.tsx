import { Outlet, createFileRoute } from "@tanstack/react-router";
import { PermissionGate } from "#/shared/layout/PermissionGate";

export const Route = createFileRoute("/_authenticated/reports")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="reports.view">
      <Outlet />
    </PermissionGate>
  );
}
