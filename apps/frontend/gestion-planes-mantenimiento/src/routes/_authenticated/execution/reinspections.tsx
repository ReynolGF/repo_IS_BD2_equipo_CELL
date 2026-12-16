import {
  ReinspectionsPage,
} from "#/features/execution/presentation/pages/ReinspectionsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_authenticated/execution/reinspections",
)({
  component: ReinspectionsPage,
});
