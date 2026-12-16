import {
  CriticalityReinspectionsPage,
} from "#/features/reports/presentation/pages/CriticalityReinspectionsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_authenticated/reports/criticality-reinspections",
)({
  component: CriticalityReinspectionsPage,
});
