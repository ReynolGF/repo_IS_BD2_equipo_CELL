"""Solicitudes de reinspección (RF21 a RF24).

Reglas:

* Solo el operario que registró una intervención puede pedir su reinspección, indicando el motivo
  (RF21). Una intervención no puede tener dos solicitudes pendientes a la vez.
* Puede pedir el apoyo de un técnico adicional, que debe estar activo y autorizado en la línea del
  plan (RF22).
* Resuelve cualquier técnico activo autorizado en la línea del plan: queda registrado quién, cuándo
  y el resultado manual (RF23). La resolución no modifica el resultado de la intervención original.
* El operario consulta sus solicitudes; los técnicos, las de sus líneas; jefe y administrador, todas
  (RF24).
"""

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError, PermissionDeniedError
from app.models.execution import Reinspection
from app.models.plans import Plan
from app.models.users import Operator
from app.repositories import execution as repo
from app.schemas.execution import ReinspectionCreate


def _line_of(db: Session, id_plan: int) -> int:
    """Devuelve la línea de un plan."""
    plan = db.get(Plan, id_plan)
    assert plan is not None  # la FK de la intervención garantiza que existe
    return plan.id_line


def request_reinspection(
    db: Session, operator: Operator, id_intervention: int, data: ReinspectionCreate
) -> Reinspection:
    """Solicita la reinspección de una intervención propia.

    Raises:
        NotFoundError: La intervención no existe.
        PermissionDeniedError: La intervención la registró otro operario.
        ConflictError: La intervención ya tiene una reinspección pendiente.
    """
    intervention = repo.get_intervention(db, id_intervention)
    if intervention is None:
        raise NotFoundError("Intervención no encontrada")
    if intervention.id_operator != operator.id_operator:
        raise PermissionDeniedError(
            "Solo puedes pedir la reinspección de tus propias intervenciones"
        )
    if repo.has_pending_reinspection(db, id_intervention):
        raise ConflictError("Esta intervención ya tiene una reinspección pendiente")

    reinspection = Reinspection(
        id_intervention=id_intervention,
        reason=data.reason,
    )
    db.add(reinspection)
    db.commit()
    return _require(db, reinspection.id_reinspection)


def _require(db: Session, id_reinspection: int) -> Reinspection:
    """Devuelve la reinspección con sus relaciones o lanza ``NotFoundError``."""
    reinspection = repo.get_reinspection(db, id_reinspection)
    if reinspection is None:
        raise NotFoundError("Reinspección no encontrada")
    return reinspection
