export interface Operator {
  id: string;
  name: string;
  /** El backend lo devuelve al listar usuarios; el jefe no puede verlo. */
  age: number | null;
  shiftId: string;
  shiftName: string;
  lineIds: string[];
  lineNames: string[];
  /** Tareas con intervención / tareas de sus planes asignados. */
  compliance: number | null;
  /** Explica por qué el cumplimiento no está disponible. */
  complianceNote: string | null;
  /** Planes aprobados o en ejecución asignados. */
  assignedPlans: number | null;
  /** Reinspecciones registradas a nombre del operario. */
  reinspections: number | null;
}
