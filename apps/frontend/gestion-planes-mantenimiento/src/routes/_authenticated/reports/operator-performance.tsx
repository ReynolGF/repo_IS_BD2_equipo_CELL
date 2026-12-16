import {
  OperatorPerformancePage,
} from "#/features/reports/presentation/pages/OperatorPerformancePage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_authenticated/reports/operator-performance",
)({
  component: OperatorPerformancePage,
});
