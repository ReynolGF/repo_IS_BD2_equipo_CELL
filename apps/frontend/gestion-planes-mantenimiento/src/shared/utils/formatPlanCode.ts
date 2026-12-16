/** Código visible de un plan a partir de su id y fecha de creación (p. ej. PM-2026-007). */
export function formatPlanCode(
  idPlan: number | string,
  creationDate: string,
): string {
  const year = new Date(creationDate).getFullYear();
  if (!Number.isFinite(year)) return `PM-${idPlan}`;
  return `PM-${year}-${String(idPlan).padStart(3, "0")}`;
}
