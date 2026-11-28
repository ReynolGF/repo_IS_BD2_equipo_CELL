"""Generador automático de planes: elige las tareas de un plan a partir de sus parámetros.

Es lógica pura (sin base de datos ni HTTP), así que se prueba con listas en memoria. El servicio
``app.services.plan_generation`` carga las candidatas, llama a ``generate`` y guarda el resultado.

Parámetros (RF10):

* **Criticidad:** nivel pedido; las tareas más cercanas a él se prefieren (ver
  ``RankingStrategy``). Es una preferencia, no un filtro: un plan puede mezclar niveles.
* **Proporción por tipo:** porcentajes preventivo / correctivo / predictivo, ya redondeados a
  enteros con suma entre 99 y 101. Un tipo con 0 % no se usa nunca.
* **Cobertura de sistemas:** número de equipos distintos que cubre el plan, exactamente.
* **Cantidad total:** número de tareas del plan, exactamente.

Si las candidatas no alcanzan, se lanza ``GenerationError`` con el motivo. Cuando un tipo no
tiene suficientes tareas, el hueco se completa con el tipo más rezagado respecto a lo pedido; la
distribución real puede entonces diferir de la pedida y la consulta de equilibrio lo refleja.
"""

from collections import Counter
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal

from app.db.enums import Criticality, TaskType
from app.generators.strategies import ProximityRanking, RankingStrategy

# Orden fijo de los tipos: desempata de forma determinista.
TYPE_ORDER: tuple[TaskType, ...] = (TaskType.preventive, TaskType.corrective, TaskType.predictive)


class GenerationError(Exception):
    """No se puede construir un plan con los parámetros y las tareas disponibles."""


@dataclass(frozen=True)
class Candidate:
    """Tarea candidata a entrar en el plan."""

    id_task: int
    id_equipment: int
    type: TaskType
    criticality: Criticality


@dataclass(frozen=True)
class GenerationParams:
    """Parámetros de generación de un plan."""

    criticality: Criticality
    percentages: Mapping[TaskType, int]
    total: int
    coverage: int


def round_half_up(value: float) -> int:
    """Redondea al entero más cercano; los empates (x.5) suben.

    Example:
        >>> round_half_up(33.5), round_half_up(33.4), round_half_up(0.5)
        (34, 33, 1)
    """
    return int(Decimal(str(value)).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def _choose_equipment(
    by_equipment: Mapping[int, Sequence[Candidate]], params: GenerationParams
) -> list[int]:
    """Elige los equipos que cubrirá el plan.

    Parte de los ``coverage`` primeros equipos (los que tienen la mejor tarea según la
    estrategia) y, si entre todos no suman tareas suficientes, cambia el equipo con menos tareas
    por otro no elegido que tenga más, hasta alcanzar el total o no poder mejorar.

    Raises:
        GenerationError: Hay menos equipos que la cobertura pedida o no hay tareas suficientes.
    """
    if len(by_equipment) < params.coverage:
        raise GenerationError(
            f"La línea solo tiene tareas utilizables en {len(by_equipment)} equipos y se piden "
            f"{params.coverage}"
        )
    ordered = list(by_equipment)  # ya vienen ordenados por su mejor tarea
    chosen = ordered[: params.coverage]
    rest = ordered[params.coverage :]
    available = sum(len(by_equipment[eq]) for eq in chosen)
    while available < params.total and rest:
        weakest = min(chosen, key=lambda eq: len(by_equipment[eq]))
        strongest = max(rest, key=lambda eq: len(by_equipment[eq]))
        if len(by_equipment[strongest]) <= len(by_equipment[weakest]):
            break
        chosen[chosen.index(weakest)] = strongest
        rest[rest.index(strongest)] = weakest
        available += len(by_equipment[strongest]) - len(by_equipment[weakest])
    if available < params.total:
        raise GenerationError(
            f"Con {params.coverage} equipos solo hay {available} tareas utilizables y se piden "
            f"{params.total}"
        )
    return chosen
