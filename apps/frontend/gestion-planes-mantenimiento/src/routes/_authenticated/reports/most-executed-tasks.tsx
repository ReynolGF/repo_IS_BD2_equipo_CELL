import {
  MostExecutedTasksPage,
} from "#/features/reports/presentation/pages/MostExecutedTasksPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute(
  "/_authenticated/reports/most-executed-tasks",
)({
  component: MostExecutedTasksPage,
});
