/**
 * Ruta file-based de TanStack Router (`login.tsx`). Generada en `routeTree.gen.ts`; declara el componente de página, permisos de UI y validación de search params cuando aplica.
 */

import { createFileRoute, redirect } from "@tanstack/react-router";
import { getActiveSession } from "#/features/auth/presentation/store/sessionStore";
import { LoginPage } from "#/features/auth/presentation/pages/LoginPage";

/**
 * Declaración de ruta file-based de TanStack Router.
 *
 * Define `beforeLoad` (redirección según sesión), `component`, `errorComponent`/`notFoundComponent` o `validateSearch` según la ruta. El árbol resultante se genera en `routeTree.gen.ts`.
 */
export const Route = createFileRoute("/login")({
  beforeLoad: () => {
    if (getActiveSession()) throw redirect({ to: "/" });
  },
  component: LoginPage,
});
