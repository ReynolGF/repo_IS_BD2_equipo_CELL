import { ShiftsPage } from "#/features/shifts/presentation/pages/ShiftsPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/shifts")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="shifts.view">
      <ShiftsPage />
    </PermissionGate>
  );
}
