"""Máquina de estados del plan (RF16).

::

    generated ──validar──▶ validated ──aprobar──▶ approved ──iniciar──▶ in_execution ──▶ completed
                               │
                               └──pedir plan nuevo──▶ rejected

``rejected`` y ``completed`` son estados finales: el plan sigue en la base de datos como
registro, pero no admite más cambios (ni validaciones, ni revisiones, ni asignaciones).
Esta es la única tabla de transiciones permitidas; todos los servicios cambian el estado a
través de ``transition``.
"""

from app.core.events import PlanStatusChanged, plan_status_events
from app.core.exceptions import ConflictError
from app.db.enums import PlanStatus
from app.models.plans import Plan

ALLOWED_TRANSITIONS: dict[PlanStatus, frozenset[PlanStatus]] = {
    PlanStatus.generated: frozenset({PlanStatus.validated}),
    PlanStatus.validated: frozenset({PlanStatus.approved, PlanStatus.rejected}),
    PlanStatus.approved: frozenset({PlanStatus.in_execution}),
    PlanStatus.in_execution: frozenset({PlanStatus.completed}),
    PlanStatus.rejected: frozenset(),
    PlanStatus.completed: frozenset(),
}

FINAL_STATES = frozenset({PlanStatus.rejected, PlanStatus.completed})


def can_transition(current: PlanStatus, new: PlanStatus) -> bool:
    """Indica si el plan puede pasar del estado ``current`` al ``new``."""
    return new in ALLOWED_TRANSITIONS[current]


def transition(plan: Plan, new: PlanStatus) -> None:
    """Cambia el estado del plan si la transición está permitida.

    Raises:
        ConflictError: La transición no está permitida desde el estado actual.
    """
    if not can_transition(plan.status, new):
        raise ConflictError(
            f"El plan está en estado «{plan.status.value}» y no puede pasar a «{new.value}»"
        )
    old = plan.status
    plan.status = new
    plan_status_events.publish(
        PlanStatusChanged(id_plan=plan.id_plan, old_status=old, new_status=new)
    )
