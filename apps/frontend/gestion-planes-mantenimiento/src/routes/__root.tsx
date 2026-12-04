import { Outlet, createRootRoute } from "@tanstack/react-router";
import { NotFoundPage } from "#/shared/Errors/NotFoundPage";
import "../styles.css";

export const Route = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: NotFoundPage,
});
