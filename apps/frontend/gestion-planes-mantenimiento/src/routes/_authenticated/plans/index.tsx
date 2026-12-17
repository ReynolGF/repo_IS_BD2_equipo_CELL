/**
 * Ruta file-based de TanStack Router (`_authenticated/plans/index.tsx`). Generada en `routeTree.gen.ts`; declara el componente de página, permisos de UI y validación de search params cuando aplica.
 */

import { createFileRoute } from "@tanstack/react-router";
import {
  plansSearchSchema,
} from "#/features/plans/application/schemas/planesSearch.schema";
import { PlansRoutePage } from "#/features/plans/presentation/pages/PlansRoutePage";
import type { PlansSearch } from "#/features/plans/presentation/pages/PlansPage";

/**
 * Declaración de ruta file-based de TanStack Router.
 *
 * Define `beforeLoad` (redirección según sesión), `component`, `errorComponent`/`notFoundComponent` o `validateSearch` según la ruta. El árbol resultante se genera en `routeTree.gen.ts`.
 */
export const Route = createFileRoute("/_authenticated/plans/")({
  validateSearch: (search: Record<string, unknown>): PlansSearch =>
    plansSearchSchema.parse(search),
  staticData: { permission: "plans.view" },
  component: PlansRoutePage,
});
