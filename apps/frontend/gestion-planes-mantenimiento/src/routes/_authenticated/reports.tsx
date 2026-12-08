import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/reports")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="reports.view">
      <div>Hello "/_authenticated/reports"!</div>;
    </PermissionGate>
  );
}
