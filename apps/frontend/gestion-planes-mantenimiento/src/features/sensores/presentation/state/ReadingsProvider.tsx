import { useReducer, type PropsWithChildren } from "react";
import { ReadingsDispatchContext, ReadingsStateContext } from "./readingsContext";
import { createInitialReadingsState, readingsReducer } from "./readingsReducer";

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
