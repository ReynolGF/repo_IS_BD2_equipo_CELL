export interface Operator {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  /** El backend lo devuelve al listar usuarios; el jefe no puede verlo. */
  age: number | null;
  shiftId: string;
  shiftName: string;
  lineIds: string[];
  lineNames: string[];
  /** Tareas con intervención / tareas de sus planes asignados (0 % si no hay). */
  compliance: number;
  /** Planes aprobados o en ejecución asignados. */
  assignedPlans: number;
  /** Reinspecciones registradas a nombre del operario. */
  reinspections: number;
}
