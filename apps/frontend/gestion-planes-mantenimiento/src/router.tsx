/**
 * Fábrica del router de TanStack Router a partir del árbol generado `routeTree.gen.ts`. Importa `app/layout/routePermission` por efecto secundario para habilitar `staticData.permission` tipado.
 */

import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import "./app/layout/routePermission";

/**
 * Crea una instancia de TanStack Router con `routeTree`, restauración de scroll, precarga por intención (`defaultPreload: "intent"`) y `defaultPreloadStaleTime: 0`.
 *
 * @returns Router configurado y registrado en el módulo `@tanstack/react-router`.
 */
export function getRouter() {
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
