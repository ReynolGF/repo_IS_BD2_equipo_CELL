import { sensorsSearchSchema } from "#/features/sensores/application/schemas/sensorsSearch.schema";
import {
  SensorsPage,
  type SensorsSearch,
} from "#/features/sensores/presentation/pages/SensorsPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/sensors/")({
  validateSearch: (search: Record<string, unknown>): SensorsSearch =>
    sensorsSearchSchema.parse(search),
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  return (
    <PermissionGate permission="sensors.view">
      <SensorsPage
        search={search}
        onSearchChange={(patch) =>
          void navigate({
            to: "/sensors",
            search: { ...search, ...patch },
            replace: true,
          })
        }
      />
    </PermissionGate>
  );
}
