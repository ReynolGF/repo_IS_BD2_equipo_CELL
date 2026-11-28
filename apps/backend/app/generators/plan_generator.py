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
