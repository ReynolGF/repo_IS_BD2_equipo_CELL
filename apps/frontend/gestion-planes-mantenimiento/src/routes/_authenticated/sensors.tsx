import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/sensors")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="sensors.view">
      <div>Hello "/_authenticated/sensors"!</div>;
    </PermissionGate>
  );
}
