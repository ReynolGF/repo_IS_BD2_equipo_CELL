export interface CreateOperatorCommand {
  name: string;
  email: string;
  password: string;
  age: number;
  shift: "morning" | "afternoon" | "night";
  lineIds?: string[];
}
