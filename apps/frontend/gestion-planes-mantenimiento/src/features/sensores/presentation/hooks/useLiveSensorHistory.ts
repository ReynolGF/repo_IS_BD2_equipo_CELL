/**
 * Hook que expone el buffer en memoria `liveHistoryStore` a React mediante `useSyncExternalStore`.
 */

import { useSyncExternalStore } from "react";
import { liveHistoryStore, type LiveChartPoint } from "../state/liveHistoryStore";

/**
 * Suscribe el componente al buffer de los últimos 60 puntos en vivo.
 *
 * @returns Lista de `LiveChartPoint` del filtro activo.
 */
export function useLiveSensorHistory(): LiveChartPoint[] {
  return useSyncExternalStore(
    liveHistoryStore.subscribe,
    liveHistoryStore.getSnapshot,
    liveHistoryStore.getSnapshot,
  );
}
