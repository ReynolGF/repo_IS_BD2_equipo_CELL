import { getActiveSession } from "#/features/auth";
import { LoginPage } from "#/features/auth/presentation/pages/LoginPage";
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/login")({
  beforeLoad: () => {
    if (getActiveSession()) throw redirect({ to: "/" });
  },
  component: LoginPage,
});
