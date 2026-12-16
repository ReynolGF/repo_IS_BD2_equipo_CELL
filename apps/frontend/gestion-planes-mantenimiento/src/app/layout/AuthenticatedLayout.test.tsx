import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from "@tanstack/react-router";
import { AuthenticatedLayout } from "./AuthenticatedLayout";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { makeSession, userForRole } from "#/test/factories";
import type { Permission } from "#/shared/domain/auth/Permission";

vi.mock("#/features/dashboard/presentation/hooks/useDashboardSummary", () => ({
  useDashboardSummary: () => ({ data: undefined }),
}));

function renderLayout(permission: Permission | undefined, path = "/app/hija") {
  const rootRoute = createRootRoute({ component: () => <Outlet /> });
  const layoutRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/app",
    component: AuthenticatedLayout,
  });
  const childRoute = createRoute({
    getParentRoute: () => layoutRoute,
    path: "/hija",
    component: () => <p>Contenido de la ruta hija</p>,
    ...(permission ? { staticData: { permission } } : {}),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      layoutRoute.addChildren([childRoute]),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return render(<RouterProvider router={router} />);
}

beforeEach(() => {
  useSessionStore.setState({
    session: makeSession({ user: userForRole("admin") }),
  });
});

describe("AuthenticatedLayout", () => {
  it("usa el permiso de la coincidencia más profunda y permite el acceso", async () => {
    renderLayout("reports.view");
    expect(
      await screen.findByText("Contenido de la ruta hija"),
    ).toBeInTheDocument();
  });

  it("muestra acceso denegado cuando el rol no tiene el permiso solicitado", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    renderLayout("lines.manage");
    expect(
      await screen.findByText("Esta sección no está disponible para tu perfil"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Contenido de la ruta hija"),
    ).not.toBeInTheDocument();
  });

  it("renderiza el outlet sin gate cuando la ruta no declara permiso", async () => {
    renderLayout(undefined);
    expect(
      await screen.findByText("Contenido de la ruta hija"),
    ).toBeInTheDocument();
  });
});
