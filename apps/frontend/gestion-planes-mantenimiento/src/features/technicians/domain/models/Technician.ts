export interface Technician {
  id: string;
  name: string;
  specialty: string;
  email: string;
  lineIds: string[];
  lineNames: string[];
  /** Se calcula contando planes aprobados/en ejecución; null si no hay acceso. */
  activePlans: number | null;
  /** Se calcula contando tareas del creador; null si no hay acceso. */
  createdTasks: number | null;
}
