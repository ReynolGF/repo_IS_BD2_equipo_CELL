export interface ShiftOperator {
  id: string;
  name: string;
  compliance: number;
}

export interface Shift {
  id: string;
  name: string;
  operators: ShiftOperator[];
  lineNames: string[];
  activePlans: number;
  averageCompliance: number;
  reinspections: number;
}
