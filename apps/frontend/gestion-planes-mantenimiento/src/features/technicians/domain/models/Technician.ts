export interface Technician {
  id: string;
  name: string;
  specialty: string;
  email: string;
  isActive: boolean;
  lineIds: string[];
  lineNames: string[];
  /** Permiso de generación en sus líneas autorizadas. */
  canGenerate: boolean;
  /** Permiso de validación en sus líneas autorizadas. */
  canValidate: boolean;
  /** Se calcula contando planes aprobados/en ejecución; null si no hay acceso. */
  activePlans: number | null;
  /** Se calcula contando tareas del creador; null si no hay acceso. */
  createdTasks: number | null;
}
