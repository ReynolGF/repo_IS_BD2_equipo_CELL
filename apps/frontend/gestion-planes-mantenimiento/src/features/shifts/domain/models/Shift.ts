interface ShiftOperator {
  id: string;
  name: string;
  /** Tareas con intervención / tareas de sus planes asignados (0 % si no hay). */
  compliance: number;
}

export interface Shift {
  id: string;
  name: string;
  operators: ShiftOperator[];
  lineNames: string[];
  /** Planes aprobados o en ejecución asignados a sus operarios. */
  activePlans: number;
  /** Promedio de cumplimiento de los operarios del turno. */
  averageCompliance: number;
  /** Reinspecciones solicitadas por sus operarios. */
  reinspections: number;
}
