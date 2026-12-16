import {
  PlanPerformancePage,
} from "#/features/reports/presentation/pages/PlanPerformancePage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_authenticated/reports/plan-performance",
)({
  component: PlanPerformancePage,
});
