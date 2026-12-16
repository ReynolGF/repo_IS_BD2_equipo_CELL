import { TasksPage } from "#/features/tasks/presentation/pages/TasksPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/tasks")({
  staticData: { permission: "tasks.view" },
  component: TasksPage,
});
