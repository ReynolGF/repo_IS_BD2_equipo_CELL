import { createFileRoute } from "@tanstack/react-router";
import {
  plansSearchSchema,
} from "#/features/plans/application/schemas/planesSearch.schema";
import { PlansRoutePage } from "#/features/plans/presentation/pages/PlansRoutePage";
import type { PlansSearch } from "#/features/plans/presentation/pages/PlansPage";

export const Route = createFileRoute("/_authenticated/plans/")({
  validateSearch: (search: Record<string, unknown>): PlansSearch =>
    plansSearchSchema.parse(search),
  staticData: { permission: "plans.view" },
  component: PlansRoutePage,
});
