import { SystemsPage } from "#/features/systems/presentation/pages/SystemsPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/systems")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="systems.view">
      <SystemsPage />
    </PermissionGate>
  );
}
