"""Estrategias de ordenación de tareas candidatas (patrón *Strategy*).

El generador de planes necesita decidir qué tarea es «mejor» cuando hay más candidatas que
huecos. Esa decisión es intercambiable: cada estrategia implementa ``RankingStrategy`` y el
generador no sabe cuál usa. Añadir otro criterio es añadir una clase y registrarla en
``RANKING_STRATEGIES``, sin tocar el generador.
"""

from typing import Protocol

from app.db.enums import Criticality

# Orden numérico de la criticidad: sirve para medir distancias entre niveles.
CRITICALITY_RANK: dict[Criticality, int] = {
    Criticality.low: 0,
    Criticality.medium: 1,
    Criticality.high: 2,
}


class RankingStrategy(Protocol):
    """Criterio para ordenar candidatas: la de clave menor se prefiere."""

    def sort_key(self, task_criticality: Criticality, requested: Criticality) -> tuple[int, ...]:
        """Devuelve la clave de ordenación de una tarea.

        Args:
            task_criticality: Criticidad de la tarea candidata.
            requested: Criticidad que se pidió para el plan.
        """
        ...


class ProximityRanking:
    """Prefiere las tareas cuya criticidad está más cerca de la pedida.

    Con el nivel ``medium`` las tareas ``high`` se prefieren a las ``low`` (ante igual distancia
    gana la más crítica). Es el criterio por defecto.
    """

    def sort_key(self, task_criticality: Criticality, requested: Criticality) -> tuple[int, ...]:
        """Distancia al nivel pedido y, en caso de empate, mayor criticidad primero."""
        rank = CRITICALITY_RANK[task_criticality]
        return (abs(rank - CRITICALITY_RANK[requested]), -rank)


class MostCriticalRanking:
    """Prefiere siempre las tareas más críticas, sin importar el nivel pedido."""

    def sort_key(self, task_criticality: Criticality, requested: Criticality) -> tuple[int, ...]:
        """Mayor criticidad primero."""
        return (-CRITICALITY_RANK[task_criticality],)


RANKING_STRATEGIES: dict[str, RankingStrategy] = {
    "proximity": ProximityRanking(),
    "most_critical": MostCriticalRanking(),
}
DEFAULT_STRATEGY = "proximity"


def get_strategy(name: str) -> RankingStrategy:
    """Devuelve la estrategia registrada con ese nombre.

    Raises:
        KeyError: No existe una estrategia con ese nombre.
    """
    return RANKING_STRATEGIES[name]
