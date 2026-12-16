import { createContext, useContext, type Dispatch } from "react";
import type { ReadingsAction, ReadingsState } from "./readingsReducer";

export const ReadingsStateContext = createContext<ReadingsState | null>(null);
export const ReadingsDispatchContext =
  createContext<Dispatch<ReadingsAction> | null>(null);

export function useReadingsState(): ReadingsState {
  const context = useContext(ReadingsStateContext);
  if (!context) {
    throw new Error("useReadingsState debe usarse dentro de ReadingsProvider.");
  }
  return context;
}

export function useReadingsDispatch(): Dispatch<ReadingsAction> {
  const context = useContext(ReadingsDispatchContext);
  if (!context) {
    throw new Error(
      "useReadingsDispatch debe usarse dentro de ReadingsProvider.",
    );
  }
  return context;
}
