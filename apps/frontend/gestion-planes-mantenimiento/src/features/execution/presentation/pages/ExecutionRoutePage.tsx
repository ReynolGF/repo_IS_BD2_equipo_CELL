/**
 * Envoltorio de ruta `/execution`: conecta los search params validados con `ExecutionPage`.
 */

import { useNavigate, useSearch } from "@tanstack/react-router";
import { ExecutionPage } from "./ExecutionPage";

/**
 * Página de ruta `/execution`.
 *
 * @returns `ExecutionPage` con `search` y un `onSearchChange` que actualiza `plan` en la URL con `replace: true`.
 */
export function ExecutionRoutePage() {
  const search = useSearch({ from: "/_authenticated/execution/" });
  const navigate = useNavigate();
  return (
    <ExecutionPage
      search={search}
      onSearchChange={(patch) =>
        void navigate({
          to: "/execution",
          search: { ...search, ...patch },
          replace: true,
        })
      }
    />
  );
}
