import { useReducer, type PropsWithChildren } from "react";
import { ExecutionDispatchContext, ExecutionStateContext } from "./executionContext";
import { createInitialExecutionState, executionReducer } from "./executionReducer";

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
