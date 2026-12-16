import { createFileRoute, redirect } from "@tanstack/react-router";
import { AuthenticatedLayout } from "#/app/layout/AuthenticatedLayout";
import { ErrorPage } from "#/shared/errors/ErrorPage";
import { getActiveSession } from "#/features/auth/presentation/store/sessionStore";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (!getActiveSession()) throw redirect({ to: "/login" });
  },
  component: AuthenticatedLayout,
  errorComponent: ErrorPage,
});
