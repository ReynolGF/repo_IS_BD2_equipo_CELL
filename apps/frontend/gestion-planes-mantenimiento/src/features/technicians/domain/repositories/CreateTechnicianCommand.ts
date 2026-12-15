export interface CreateTechnicianCommand {
  name: string;
  email: string;
  specialty: string;
  password: string;
  lineIds?: string[];
  canGenerate?: boolean;
  canValidate?: boolean;
}
