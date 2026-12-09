import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell } from "#/shared/layout/AppShell";
import { getActiveSession } from "#/features/auth";
import { ErrorPage } from "#/shared/Errors/ErrorPage";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (!getActiveSession()) throw redirect({ to: "/login" });
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
  errorComponent: ErrorPage,
});
