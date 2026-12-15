export interface UpdateTechnicianCommand {
  id: string;
  name?: string;
  email?: string;
  specialty?: string;
  password?: string;
  isActive?: boolean;
  lineIds?: string[];
  canGenerate?: boolean;
  canValidate?: boolean;
}
