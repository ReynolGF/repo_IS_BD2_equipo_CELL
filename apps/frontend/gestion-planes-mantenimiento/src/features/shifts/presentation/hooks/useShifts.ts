/**
 * Hook de consulta de turnos con TanStack Query (`shiftKeys.all`).
 */

import { useQuery } from "@tanstack/react-query";
import { shiftKeys } from "#/shared/query/queryKeys";
import { shiftUseCases } from "../../composition";

/**
 * Consulta los turnos agregados (`shiftUseCases.getShifts`).
 *
 * @returns Resultado de `useQuery` con clave `shiftKeys.all`.
 */
export const useShifts = () =>
  useQuery({
    queryKey: shiftKeys.all,
    queryFn: () => shiftUseCases.getShifts(),
  });
