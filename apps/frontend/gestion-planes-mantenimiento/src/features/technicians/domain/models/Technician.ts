export interface Technician {
  id: string;
  name: string;
  specialty: string;
  email: string;
  lineIds: string[];
  lineNames: string[];
  activePlans: number;
  createdTasks: number;
}
