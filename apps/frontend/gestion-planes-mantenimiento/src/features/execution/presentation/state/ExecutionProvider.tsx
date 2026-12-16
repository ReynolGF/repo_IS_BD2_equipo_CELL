/**
 * Proveedor React que gestiona el estado local de la página de ejecución con `useReducer` y lo reparte mediante los contextos de estado y dispatch.
 */

import { useReducer, type PropsWithChildren } from "react";
import { ExecutionDispatchContext, ExecutionStateContext } from "./executionContext";
import { createInitialExecutionState, executionReducer } from "./executionReducer";

/**
 * Proveedor del estado de ejecución.
 *
 * @param props - `children`.
 * Inicializa `executionReducer` con `createInitialExecutionState` y envuelve a los hijos en `ExecutionStateContext.Provider` y `ExecutionDispatchContext.Provider`.
 */
export function ExecutionProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(
    executionReducer,
    undefined,
    createInitialExecutionState,
  );
  return (
    <ExecutionStateContext.Provider value={state}>
      <ExecutionDispatchContext.Provider value={dispatch}>
        {children}
      </ExecutionDispatchContext.Provider>
    </ExecutionStateContext.Provider>
  );
}
