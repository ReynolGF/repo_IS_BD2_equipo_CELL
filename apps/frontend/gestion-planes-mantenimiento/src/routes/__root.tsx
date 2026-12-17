/**
 * Ruta file-based de TanStack Router (`__root.tsx`). Generada en `routeTree.gen.ts`; declara el componente de página, permisos de UI y validación de search params cuando aplica.
 */

import { Outlet, createRootRoute } from "@tanstack/react-router";
import { ErrorPage } from "#/shared/errors/ErrorPage";
import { NotFoundPage } from "#/shared/errors/NotFoundPage";
import "../styles.css";

/**
 * Declaración de ruta file-based de TanStack Router.
 *
 * Define `beforeLoad` (redirección según sesión), `component`, `errorComponent`/`notFoundComponent` o `validateSearch` según la ruta. El árbol resultante se genera en `routeTree.gen.ts`.
 */
export const Route = createRootRoute({
  component: () => <Outlet />,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorPage,
});
