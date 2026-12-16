/**
 * Ruta file-based de TanStack Router (`_authenticated/sensors/index.tsx`). Generada en `routeTree.gen.ts`; declara el componente de página, permisos de UI y validación de search params cuando aplica.
 */

import { createFileRoute } from "@tanstack/react-router";
import {
  sensorsSearchSchema,
} from "#/features/sensores/application/schemas/sensorsSearch.schema";
import {
  SensorsRoutePage,
} from "#/features/sensores/presentation/pages/SensorsRoutePage";
import type { SensorsSearch } from "#/features/sensores/presentation/pages/SensorsPage";

/**
 * Declaración de ruta file-based de TanStack Router.
 *
 * Define `beforeLoad` (redirección según sesión), `component`, `errorComponent`/`notFoundComponent` o `validateSearch` según la ruta. El árbol resultante se genera en `routeTree.gen.ts`.
 */
export const Route = createFileRoute("/_authenticated/sensors/")({
  validateSearch: (search: Record<string, unknown>): SensorsSearch =>
    sensorsSearchSchema.parse(search),
  staticData: { permission: "sensors.view" },
  component: SensorsRoutePage,
});
