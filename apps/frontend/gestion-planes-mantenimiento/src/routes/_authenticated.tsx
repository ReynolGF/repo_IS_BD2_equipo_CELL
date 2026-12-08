import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell } from "#/shared/layout/AppShell";
import { ErrorPage } from "#/shared/errors/ErrorPage";
import { getActiveSession } from "#/features/auth";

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
