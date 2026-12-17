/**
 * Contextos de React para el estado y el dispatch del reducer de lecturas, con hooks protegidos.
 */

import { createContext, useContext, type Dispatch } from "react";
import type { ReadingsAction, ReadingsState } from "./readingsReducer";

/**
 * Contexto de solo lectura del estado de lecturas.
 */
export const ReadingsStateContext = createContext<ReadingsState | null>(null);
/**
 * Contexto del `dispatch` de acciones de lecturas.
 */
export const ReadingsDispatchContext =
  createContext<Dispatch<ReadingsAction> | null>(null);

/**
 * Lee el estado de lecturas del contexto.
 *
 * @returns `ReadingsState`.
 * @throws Error si se usa fuera de `ReadingsProvider`.
 */
export function useReadingsState(): ReadingsState {
  const context = useContext(ReadingsStateContext);
  if (!context) {
    throw new Error("useReadingsState debe usarse dentro de ReadingsProvider.");
  }
  return context;
}

/**
 * Obtiene el `dispatch` de acciones de lecturas.
 *
 * @returns Función `dispatch`.
 * @throws Error si se usa fuera de `ReadingsProvider`.
 */
export function useReadingsDispatch(): Dispatch<ReadingsAction> {
  const context = useContext(ReadingsDispatchContext);
  if (!context) {
    throw new Error(
      "useReadingsDispatch debe usarse dentro de ReadingsProvider.",
    );
  }
  return context;
}
