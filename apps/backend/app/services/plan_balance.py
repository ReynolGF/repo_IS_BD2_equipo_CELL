"""Criterios de equilibrio de un plan (consulta 5, RF30).

Decisión acordada: un plan está equilibrado si cumple las tres condiciones siguientes.

1. Para cada tipo de mantenimiento, el porcentaje real de tareas difiere del solicitado en no más
   de ``PERCENTAGE_TOLERANCE`` puntos porcentuales.
2. Cubre exactamente el número de sistemas (equipos) solicitado.
3. Ningún equipo concentra más de ``MAX_SHARE_FACTOR`` veces la parte equitativa de tareas
   (total de tareas dividido entre los sistemas cubiertos).
"""

from collections.abc import Mapping
from dataclasses import dataclass, field

from app.db.enums import TaskType

PERCENTAGE_TOLERANCE = 10
MAX_SHARE_FACTOR = 2


@dataclass(frozen=True)
class BalanceResult:
    """Veredicto de equilibrio y, si no se cumple, los motivos."""

    balanced: bool
    reasons: list[str] = field(default_factory=list)


def real_percentages(counts_by_type: Mapping[TaskType, int]) -> dict[TaskType, float]:
    """Porcentaje real de tareas de cada tipo (0 si el plan no tiene tareas)."""
    total = sum(counts_by_type.values())
    return {t: (counts_by_type.get(t, 0) * 100 / total if total else 0.0) for t in TaskType}


def evaluate_balance(
    *,
    requested_percentages: Mapping[TaskType, int],
    counts_by_type: Mapping[TaskType, int],
    counts_by_equipment: Mapping[int, int],
    requested_coverage: int,
) -> BalanceResult:
    """Aplica los tres criterios de equilibrio y devuelve el veredicto con sus motivos."""
    reasons: list[str] = []
    real = real_percentages(counts_by_type)
    for task_type in TaskType:
        deviation = abs(real[task_type] - requested_percentages[task_type])
        if deviation > PERCENTAGE_TOLERANCE:
            reasons.append(
                f"{task_type.value}: {real[task_type]:.0f} % real frente a "
                f"{requested_percentages[task_type]} % solicitado"
            )
    covered = len(counts_by_equipment)
    if covered != requested_coverage:
        reasons.append(f"cobertura: {covered} sistemas frente a {requested_coverage} solicitados")
    if covered:
        equitable = sum(counts_by_equipment.values()) / covered
        if max(counts_by_equipment.values()) > MAX_SHARE_FACTOR * equitable:
            reasons.append("un sistema concentra más del doble de su parte equitativa")
    return BalanceResult(balanced=not reasons, reasons=reasons)
