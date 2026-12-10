import { LinesPage } from "#/features/lines/presentation/pages/LinesPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/lines")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="lines.view">
      <LinesPage />
    </PermissionGate>
  );
}
