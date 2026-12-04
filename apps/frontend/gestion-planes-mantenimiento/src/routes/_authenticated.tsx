import { Outlet, createFileRoute } from "@tanstack/react-router";
import { AppShell } from "#/shared/layout/AppShell";
import { ErrorPage } from "#/shared/Errors/ErrorPage";

export const Route = createFileRoute("/_authenticated")({
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
  errorComponent: ErrorPage,
});
