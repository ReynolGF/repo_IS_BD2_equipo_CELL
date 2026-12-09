import { TasksPage } from "#/features/tasks/presentation/pages/TasksPage";
import { PermissionGate } from "#/shared/layout/PermissionGate";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/tasks")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <PermissionGate permission="tasks.view">
      <TasksPage />
    </PermissionGate>
  );
}
