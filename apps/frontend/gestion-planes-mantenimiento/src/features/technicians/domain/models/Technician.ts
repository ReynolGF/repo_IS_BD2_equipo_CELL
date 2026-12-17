/**
 * Técnico de mantenimiento.
 *
 * `authorizations` conserva los permisos reales por línea (`can_generate`/`can_validate` tal
 * como los guarda `line_authorization` en el backend). `lineIds`, `lineNames`, `canGenerate`
 * y `canValidate` son derivados agregados que se mantienen para listados y resúmenes.
 * `activePlans` y `createdTasks` son `null` si no se pudo consultar la información.
 */

/**
 * Autorización de un técnico en una línea concreta (espejo de `line_authorization`).
 */
export interface TechnicianLineAuthorization {
  lineId: string;
  lineName: string;
  canGenerate: boolean;
  canValidate: boolean;
}

export interface Technician {
  id: string;
  name: string;
  specialty: string;
  email: string;
  isActive: boolean;
  lineIds: string[];
  lineNames: string[];
  /** Autorizaciones por línea tal como las devuelve el backend. */
  authorizations: TechnicianLineAuthorization[];
  /** Permiso agregado de generación (`every` sobre las líneas autorizadas; `true` si no hay líneas). */
  canGenerate: boolean;
  /** Permiso agregado de validación (`every` sobre las líneas autorizadas; `true` si no hay líneas). */
  canValidate: boolean;
  /** Se calcula contando planes aprobados/en ejecución; null si no hay acceso. */
  activePlans: number | null;
  /** Se calcula contando tareas del creador; null si no hay acceso. */
  createdTasks: number | null;
}
