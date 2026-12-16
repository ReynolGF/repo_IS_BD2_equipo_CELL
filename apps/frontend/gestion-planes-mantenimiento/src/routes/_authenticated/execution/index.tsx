/**
 * Ruta file-based de TanStack Router (`_authenticated/execution/index.tsx`). Generada en `routeTree.gen.ts`; declara el componente de página, permisos de UI y validación de search params cuando aplica.
 */

import { createFileRoute } from "@tanstack/react-router";
import {
  executionSearchSchema,
} from "#/features/execution/application/schemas/executionSearch.schema";
import {
  ExecutionRoutePage,
} from "#/features/execution/presentation/pages/ExecutionRoutePage";
import type {
  ExecutionSearch,
} from "#/features/execution/presentation/pages/ExecutionPage";

/**
 * Declaración de ruta file-based de TanStack Router.
 *
 * Define `beforeLoad` (redirección según sesión), `component`, `errorComponent`/`notFoundComponent` o `validateSearch` según la ruta. El árbol resultante se genera en `routeTree.gen.ts`.
 */
export const Route = createFileRoute("/_authenticated/execution/")({
  validateSearch: (search: Record<string, unknown>): ExecutionSearch =>
    executionSearchSchema.parse(search),
  component: ExecutionRoutePage,
});
