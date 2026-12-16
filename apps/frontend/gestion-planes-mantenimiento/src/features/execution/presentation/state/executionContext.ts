import { createContext, useContext, type Dispatch } from "react";
import type { ExecutionAction, ExecutionState } from "./executionReducer";

export const ExecutionStateContext = createContext<ExecutionState | null>(null);
export const ExecutionDispatchContext =
  createContext<Dispatch<ExecutionAction> | null>(null);

export function useExecutionState(): ExecutionState {
  const context = useContext(ExecutionStateContext);
  if (!context) {
    throw new Error(
      "useExecutionState debe usarse dentro de ExecutionProvider.",
    );
  }
  return context;
}

export function useExecutionDispatch(): Dispatch<ExecutionAction> {
  const context = useContext(ExecutionDispatchContext);
  if (!context) {
    throw new Error(
      "useExecutionDispatch debe usarse dentro de ExecutionProvider.",
    );
  }
  return context;
}
