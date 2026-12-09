import { Outlet, createRootRoute } from "@tanstack/react-router";
import { NotFoundPage } from "#/shared/errors/NotFoundPage";
import "../styles.css";

export const Route = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: NotFoundPage,
});
