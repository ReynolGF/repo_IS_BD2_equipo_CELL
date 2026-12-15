/**
 * El backend no expone una edición genérica de planes: solo transiciones de estado
 * (validar, revisar, asignar). Este comando se conserva para completar el contrato CRUD, pero
 * el servicio lanza un error explícito si se intenta usar.
 */
export interface UpdatePlanCommand {
  id: string;
}
