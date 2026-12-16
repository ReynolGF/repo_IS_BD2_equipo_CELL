/**
 * Envoltorio de ruta `/sensors`: conecta los search params validados con `SensorsPage`.
 */

import { useNavigate, useSearch } from "@tanstack/react-router";
import { SensorsPage } from "./SensorsPage";

/**
 * Página de ruta `/sensors`.
 *
 * @returns `SensorsPage` con `search` y un `onSearchChange` que actualiza los search params con `replace: true`.
 */
export function SensorsRoutePage() {
  const search = useSearch({ from: "/_authenticated/sensors/" });
  const navigate = useNavigate();
  return (
    <SensorsPage
      search={search}
      onSearchChange={(patch) =>
        void navigate({
          to: "/sensors",
          search: { ...search, ...patch },
          replace: true,
        })
      }
    />
  );
}
