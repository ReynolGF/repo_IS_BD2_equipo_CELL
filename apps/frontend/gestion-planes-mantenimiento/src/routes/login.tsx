import { createFileRoute, redirect } from "@tanstack/react-router";
import { getActiveSession } from "#/features/auth/presentation/store/sessionStore";
import { LoginPage } from "#/features/auth/presentation/pages/LoginPage";

export const Route = createFileRoute("/login")({
  beforeLoad: () => {
    if (getActiveSession()) throw redirect({ to: "/" });
  },
  component: LoginPage,
});
