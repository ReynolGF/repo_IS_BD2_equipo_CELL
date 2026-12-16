import { Outlet, createRootRoute } from "@tanstack/react-router";
import { ErrorPage } from "#/shared/errors/ErrorPage";
import { NotFoundPage } from "#/shared/errors/NotFoundPage";
import "../styles.css";

export const Route = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorPage,
});
