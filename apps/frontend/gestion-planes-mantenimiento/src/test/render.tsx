import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, renderHook } from "@testing-library/react";
import type { RenderOptions } from "@testing-library/react";
import type { ReactElement } from "react";

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: Infinity,
        staleTime: 0,
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
}

export function renderWithQuery(
  ui: ReactElement,
  options: Omit<RenderOptions, "wrapper"> & { client?: QueryClient } = {},
) {
  const { client = createTestQueryClient(), ...renderOptions } = options;
  const result = render(ui, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
    ...renderOptions,
  });
  return { ...result, client };
}

export function renderHookWithQuery<T>(
  hook: () => T,
  options: {
    client?: QueryClient;
    initialProps?: Record<string, unknown>;
  } = {},
) {
  const { client = createTestQueryClient(), initialProps } = options;
  const result = renderHook(hook, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
    initialProps,
  });
  return { ...result, client };
}

interface TestRouterOptions {
  path?: string;
  client?: QueryClient;
}

/**
 * Monta un componente dentro de un router de memoria real de TanStack Router.
 * Las rutas se registran como comodines para que cualquier `Link` o `navigate`
 * de la aplicación resuelva sin necesitar el árbol de rutas de producción.
 */
export function renderWithRouter(
  ui: ReactElement,
  options: TestRouterOptions = {},
) {
  const { path = "/", client } = options;
  const rootRoute = createRootRoute({
    component: () => <Outlet />,
  });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => ui,
  });
  const splatRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "$",
    component: () => ui,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, splatRoute]),
    history: createMemoryHistory({ initialEntries: [path] }),
    defaultPreload: false,
  });
  const content = <RouterProvider router={router} />;
  const effectiveClient = client ?? createTestQueryClient();
  const result = render(content, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={effectiveClient}>{children}</QueryClientProvider>
    ),
  });
  return { ...result, router, client: effectiveClient };
}

export function renderWithProviders(
  ui: ReactElement,
  options: TestRouterOptions = {},
) {
  const client = options.client ?? createTestQueryClient();
  return renderWithRouter(ui, { ...options, client });
}
