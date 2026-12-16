/**
 * Modelo de dominio de un turno agregado a partir del atributo `shift` de los operarios (no existe entidad Turno en el backend).
 */

interface ShiftOperator {
  id: string;
  name: string;
  /** Tareas con intervención / tareas de sus planes asignados (0 % si no hay). */
  compliance: number;
}

/**
 * Turno (`morning`, `afternoon`, `night`) con sus operarios, líneas, planes activos, cumplimiento promedio y reinspecciones.
 */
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
