export interface AssignPlanCommand {
  planId: string;
  operatorId: string;
  /** Fecha en formato ISO ``YYYY-MM-DD``. */
  assignmentDate: string;
}
