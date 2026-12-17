/**
 * Identificadores de permisos de interfaz (por ejemplo `plans.view`, `tasks.create`, `reports.view`). Agrupan las acciones visibles por rol; el backend sigue siendo la autoridad final.
 */
export type Permission =
  | "dashboard.view"
  | "plans.view"
  | "plans.generate"
  | "plans.validate"
  | "plans.review"
  | "plans.assign"
  | "tasks.view"
  | "tasks.create"
  | "tasks.edit"
  | "tasks.delete"
  | "lines.view"
  | "lines.manage"
  | "systems.view"
  | "systems.manage"
  | "technicians.view"
  | "technicians.manage"
  | "operators.view"
  | "operators.manage"
  | "shifts.view"
  | "execution.view"
  | "execution.execute"
  | "execution.resolveReinspection"
  | "sensors.view"
  | "reports.view";
