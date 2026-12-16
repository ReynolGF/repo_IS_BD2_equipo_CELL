import { createFileRoute } from "@tanstack/react-router";
import {
  PlanDetailRoutePage,
} from "#/features/plans/presentation/pages/PlanDetailRoutePage";

export const Route = createFileRoute("/_authenticated/plans/$planId")({
  staticData: { permission: "plans.view" },
  component: PlanDetailRoutePage,
});
