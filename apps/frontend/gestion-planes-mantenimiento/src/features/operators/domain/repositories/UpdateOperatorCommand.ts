export interface UpdateOperatorCommand {
  id: string;
  name?: string;
  email?: string;
  password?: string;
  age?: number;
  shift?: "morning" | "afternoon" | "night";
  isActive?: boolean;
  lineIds?: string[];
}
