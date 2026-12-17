/**
 * Hook que memoiza el filtro de reporte (`days`, `lineId?`, `lineIds?`) y determina si la consulta se habilita (requiere usuario). Para técnico y operario añade `lineIds` con las líneas de su sesión; admin y jefe no lo añaden y ven todas.
 */

import { useMemo } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import type { ReportDays, ReportFilter } from "../../domain/entities/reports";

/**
 * Construye el filtro de reporte y su habilitación.
 *
 * @param lineId - Línea seleccionada o `""`.
 * @param days - Periodo seleccionado.
 * @returns `{ filter, enabled }`.
 */
export function useReportContext(lineId: string, days: ReportDays) {
  const { user } = useAuthorization();
  const filter: ReportFilter = useMemo(() => {
    // Admin y jefe ven todas las líneas (el backend acota por rol); técnico y operario solo
    // pueden consultar las líneas de su sesión (`lineIds`), así que se acota explícitamente.
    const canViewAllLines =
      user?.role === "admin" || user?.role === "boss";
    const lineIds = user && !canViewAllLines ? user.lineIds : undefined;
    return {
      days,
      ...(lineId ? { lineId } : {}),
      ...(lineIds ? { lineIds } : {}),
    };
  }, [days, lineId, user]);
  return { filter, enabled: Boolean(user) };
}
