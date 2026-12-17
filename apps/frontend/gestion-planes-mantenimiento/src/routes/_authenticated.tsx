/**
 * Ruta file-based de TanStack Router (`_authenticated.tsx`). Generada en `routeTree.gen.ts`; declara el componente de página, permisos de UI y validación de search params cuando aplica.
 */

import { createFileRoute, redirect } from "@tanstack/react-router";
import { AuthenticatedLayout } from "#/app/layout/AuthenticatedLayout";
import { ErrorPage } from "#/shared/errors/ErrorPage";
import { getActiveSession } from "#/features/auth/presentation/store/sessionStore";

/**
 * Declaración de ruta file-based de TanStack Router.
 *
 * Define `beforeLoad` (redirección según sesión), `component`, `errorComponent`/`notFoundComponent` o `validateSearch` según la ruta. El árbol resultante se genera en `routeTree.gen.ts`.
 */
export const Route = createFileRoute("/_authenticated")({
  beforeLoad: () => {
    if (!getActiveSession()) throw redirect({ to: "/login" });
  },
  component: AuthenticatedLayout,
  errorComponent: ErrorPage,
});
