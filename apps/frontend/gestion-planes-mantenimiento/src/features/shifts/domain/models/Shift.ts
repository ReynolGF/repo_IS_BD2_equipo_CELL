export interface ShiftOperator {
  id: string;
  name: string;
  compliance: number | null;
}

export interface Shift {
  id: string;
  name: string;
  operators: ShiftOperator[];
  lineNames: string[];
  /** Suma de planes activos de sus operarios; null si no hay acceso. */
  activePlans: number | null;
  /** Promedio de cumplimiento de los operarios del turno. */
  averageCompliance: number | null;
  /** Suma de reinspecciones de sus operarios; null si no hay acceso. */
  reinspections: number | null;
}
