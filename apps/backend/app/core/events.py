"""Bus de eventos síncrono: patrón Observer.

Los servicios publican un evento cuando algo relevante ocurre y no saben quién escucha. Los
observadores se registran con ``subscribe`` (por ejemplo en ``app.main``). Un observador que
falla se registra en el log y no interrumpe la operación que publicó el evento ni a los demás
observadores.
"""

import logging
from collections.abc import Callable
from dataclasses import dataclass

from app.db.enums import PlanStatus

logger = logging.getLogger(__name__)


class EventBus[E]:
    """Lista de observadores de un tipo de evento."""

    def __init__(self) -> None:
        """Crea un bus sin observadores."""
        self._handlers: list[Callable[[E], None]] = []

    def subscribe(self, handler: Callable[[E], None]) -> None:
        """Registra un observador; registrar dos veces el mismo no lo duplica."""
        if handler not in self._handlers:
            self._handlers.append(handler)

    def unsubscribe(self, handler: Callable[[E], None]) -> None:
        """Quita un observador si estaba registrado."""
        if handler in self._handlers:
            self._handlers.remove(handler)

    def publish(self, event: E) -> None:
        """Notifica el evento a todos los observadores, en orden de registro."""
        for handler in list(self._handlers):
            try:
                handler(event)
            except Exception:
                logger.exception("Falló un observador al procesar %r", event)


@dataclass(frozen=True)
class PlanStatusChanged:
    """Un plan cambió de estado."""

    id_plan: int
    old_status: PlanStatus
    new_status: PlanStatus


plan_status_events: EventBus[PlanStatusChanged] = EventBus()


def log_plan_status_change(event: PlanStatusChanged) -> None:
    """Observador por defecto: deja constancia del cambio de estado en el log."""
    logger.info("Plan %s: %s -> %s", event.id_plan, event.old_status.value, event.new_status.value)
