/**
 * Envoltorio de ruta `/plans`: conecta los search params validados con `PlansPage` mediante `useSearch` y `navigate(..., { replace: true })`.
 */

import { useNavigate, useSearch } from "@tanstack/react-router";
import { PlansPage } from "./PlansPage";

/**
 * Página de ruta `/plans`.
 *
 * @returns `PlansPage` con `search` y un `onSearchChange` que fusiona el cambio en la URL reemplazando la entrada actual.
 */
export function PlansRoutePage() {
  const search = useSearch({ from: "/_authenticated/plans/" });
  const navigate = useNavigate();
  return (
    <PlansPage
      search={search}
      onSearchChange={(patch) =>
        void navigate({
          to: "/plans",
          search: { ...search, ...patch },
          replace: true,
        })
      }
    />
  );
}
