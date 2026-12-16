import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/execution")({
  staticData: { permission: "execution.view" },
  component: Outlet,
});
