import { DashboardPage } from "#/features/dashboard/presentation/pages/DashboardPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="dashboard.view">
      <DashboardPage />
    </PermissionGate>
  );
}
