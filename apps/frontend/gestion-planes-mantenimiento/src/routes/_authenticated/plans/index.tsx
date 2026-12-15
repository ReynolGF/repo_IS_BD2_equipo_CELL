import { plansSearchSchema } from "#/features/plans/application/schemas/planesSearch.schema";
import {
  PlansPage,
  type PlansSearch,
} from "#/features/plans/presentation/pages/PlansPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/plans/")({
  validateSearch: (search: Record<string, unknown>): PlansSearch =>
    plansSearchSchema.parse(search),
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  return (
    <PermissionGate permission="plans.view">
      <PlansPage
        search={search}
        onSearchChange={(patch) =>
          void navigate({
            to: "/plans",
            search: { ...search, ...patch },
            replace: true,
          })
        }
      />
      ;
    </PermissionGate>
  );
}
