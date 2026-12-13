import { TechnicianPage } from "#/features/technicians/presentation/pages/TechnicianPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/technicians")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="technicians.view">
      <TechnicianPage />
    </PermissionGate>
  );
}
