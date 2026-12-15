import { SensorsReadingsPage } from "#/features/sensores/presentation/pages/SensorsReadingsPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/sensors/readings")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="sensors.view">
      <SensorsReadingsPage />
    </PermissionGate>
  );
}
