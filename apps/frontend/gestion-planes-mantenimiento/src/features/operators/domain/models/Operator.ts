export interface Operator {
  id: string;
  name: string;
  age: number;
  shiftId: string;
  shiftName: string;
  lineIds: string[];
  lineNames: string[];
  compliance: number;
  assignedPlans: number;
  reinspections: number;
}
