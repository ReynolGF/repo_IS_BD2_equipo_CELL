/**
 * Contextos de React para el estado y el `dispatch` de la página de ejecución, con hooks que validan que se usen dentro del proveedor.
 */

import { createContext, useContext, type Dispatch } from "react";
import type { ExecutionAction, ExecutionState } from "./executionReducer";

/**
 * Contexto de solo lectura del estado de ejecución (tarea seleccionada y reinspección en resolución).
 */
export const ExecutionStateContext = createContext<ExecutionState | null>(null);
/**
 * Contexto del `dispatch` de acciones de ejecución.
 */
export const ExecutionDispatchContext =
  createContext<Dispatch<ExecutionAction> | null>(null);

/**
 * Lee el estado de ejecución del contexto.
 *
 * @returns Estado actual (`selectedTaskId`, `resolving`).
 * @throws Error si se usa fuera de `ExecutionProvider`.
 */
export function useExecutionState(): ExecutionState {
  const context = useContext(ExecutionStateContext);
  if (!context) {
    throw new Error(
      "useExecutionState debe usarse dentro de ExecutionProvider.",
    );
  }
  return context;
}

/**
 * Obtiene el `dispatch` de acciones de ejecución.
 *
 * @returns Función `dispatch`.
 * @throws Error si se usa fuera de `ExecutionProvider`.
 */
export function useExecutionDispatch(): Dispatch<ExecutionAction> {
  const context = useContext(ExecutionDispatchContext);
  if (!context) {
    throw new Error(
      "useExecutionDispatch debe usarse dentro de ExecutionProvider.",
    );
  }
  return context;
}
