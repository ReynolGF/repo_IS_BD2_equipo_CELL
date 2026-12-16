/**
 * Reducer puro de la página de ejecución: mantiene la tarea seleccionada y la reinspección en proceso de resolución.
 */

import type {
  ExecutionPlan,
  ExecutionReinspection,
} from "../../domain/entities/executionPlan";

/**
 * Reinspección en resolución junto con el plan al que pertenece.
 */
export interface ExecutionResolving {
  plan: ExecutionPlan;
  reinspection: ExecutionReinspection;
}

/**
 * Estado local de la página de ejecución (`selectedTaskId`, `resolving`).
 */
export interface ExecutionState {
  selectedTaskId: string;
  resolving: ExecutionResolving | null;
}

/** Acciones que puede interpretar el reducer de la vista de ejecución. */
export type ExecutionAction =
  | { type: "task/selected"; taskId: string }
  | { type: "task/synced"; plan: ExecutionPlan | null }
  | {
      type: "task/advancedAfterRecorded";
      plan: ExecutionPlan;
      recordedTaskId: string;
    }
  | {
      type: "resolving/started";
      plan: ExecutionPlan;
      reinspection: ExecutionReinspection;
    }
  | { type: "resolving/cleared" };

/**
 * Crea el estado inicial de ejecución (`selectedTaskId: ""`, `resolving: null`).
 *
 * @returns Objeto `ExecutionState` inicial.
 */
export function createInitialExecutionState(): ExecutionState {
  return { selectedTaskId: "", resolving: null };
}

/**
 * Reducer de la página de ejecución: selecciona la tarea activa según el plan
 * visible y controla el modal de resolución de reinspecciones.
 */
export function executionReducer(
  state: ExecutionState,
  action: ExecutionAction,
): ExecutionState {
  switch (action.type) {
    case "task/selected":
      if (state.selectedTaskId === action.taskId) return state;
      return { ...state, selectedTaskId: action.taskId };

    case "task/synced": {
      if (!action.plan) return state;
      const current = action.plan.tasks.find(
        (task) => task.id === state.selectedTaskId,
      );
      if (current && !current.completed) return state;
      const next =
        action.plan.tasks.find((task) => !task.completed) ??
        action.plan.tasks[0];
      const nextId = next?.id ?? "";
      if (nextId === state.selectedTaskId) return state;
      return { ...state, selectedTaskId: nextId };
    }

    case "task/advancedAfterRecorded": {
      const next = action.plan.tasks.find(
        (task) => !task.completed && task.id !== action.recordedTaskId,
      );
      if (!next || next.id === state.selectedTaskId) return state;
      return { ...state, selectedTaskId: next.id };
    }

    case "resolving/started":
      return {
        ...state,
        resolving: { plan: action.plan, reinspection: action.reinspection },
      };

    case "resolving/cleared":
      if (!state.resolving) return state;
      return { ...state, resolving: null };

    default:
      return state;
  }
}
