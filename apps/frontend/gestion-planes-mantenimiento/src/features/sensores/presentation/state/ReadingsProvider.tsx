/**
 * Proveedor React que gestiona el estado de la página de lecturas con `useReducer` y lo comparte mediante contextos.
 */

import { useReducer, type PropsWithChildren } from "react";
import { ReadingsDispatchContext, ReadingsStateContext } from "./readingsContext";
import { createInitialReadingsState, readingsReducer } from "./readingsReducer";

/**
 * Proveedor del estado de lecturas.
 *
 * @param props - `children`.
 * Inicializa `readingsReducer` con `createInitialReadingsState`.
 */
export function ReadingsProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(
    readingsReducer,
    undefined,
    createInitialReadingsState,
  );
  return (
    <ReadingsStateContext.Provider value={state}>
      <ReadingsDispatchContext.Provider value={dispatch}>
        {children}
      </ReadingsDispatchContext.Provider>
    </ReadingsStateContext.Provider>
  );
}
