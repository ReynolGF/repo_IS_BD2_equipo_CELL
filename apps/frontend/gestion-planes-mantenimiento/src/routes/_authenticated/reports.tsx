import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/reports")({
  staticData: { permission: "reports.view" },
  component: Outlet,
});
