import { useSyncExternalStore } from "react";
import { liveHistoryStore, type LiveChartPoint } from "../state/liveHistoryStore";

export function useLiveSensorHistory(): LiveChartPoint[] {
  return useSyncExternalStore(
    liveHistoryStore.subscribe,
    liveHistoryStore.getSnapshot,
    liveHistoryStore.getSnapshot,
  );
}
