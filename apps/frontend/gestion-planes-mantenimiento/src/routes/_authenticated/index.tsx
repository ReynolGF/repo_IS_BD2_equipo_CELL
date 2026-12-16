import { DashboardPage } from "#/features/dashboard/presentation/pages/DashboardPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/")({
  staticData: { permission: "dashboard.view" },
  component: DashboardPage,
});
