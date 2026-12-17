/**
 * Ruta file-based de TanStack Router (`_authenticated/execution/reinspections.tsx`). Generada en `routeTree.gen.ts`; declara el componente de página, permisos de UI y validación de search params cuando aplica.
 */

import {
  ReinspectionsPage,
} from "#/features/execution/presentation/pages/ReinspectionsPage";
import { createFileRoute } from "@tanstack/react-router";

/**
 * Declaración de ruta file-based de TanStack Router.
 *
 * Define `beforeLoad` (redirección según sesión), `component`, `errorComponent`/`notFoundComponent` o `validateSearch` según la ruta. El árbol resultante se genera en `routeTree.gen.ts`.
 */
export const Route = createFileRoute(
  "/_authenticated/execution/reinspections",
)({
  component: ReinspectionsPage,
});
