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

from collections.abc import Sequence
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core.exceptions import (
    BusinessRuleError,
    ConflictError,
    NotFoundError,
    PermissionDeniedError,
)
from app.db.enums import Occupation, ReinspectionStatus
from app.models.execution import Reinspection
from app.models.plans import Plan
from app.models.users import Operator, Technician, User
from app.repositories import authorizations as auth_repo
from app.repositories import execution as repo
from app.schemas.execution import ReinspectionCreate, ReinspectionResolve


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
        NotFoundError: La intervención o el técnico de apoyo no existen.
        PermissionDeniedError: La intervención la registró otro operario.
        ConflictError: La intervención ya tiene una reinspección pendiente.
        BusinessRuleError: El técnico de apoyo está inactivo o no está autorizado en la línea.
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

    if data.id_additional_technician is not None:
        if db.get(Technician, data.id_additional_technician) is None:
            raise NotFoundError("Técnico de apoyo no encontrado")
        id_line = _line_of(db, intervention.id_plan)
        if auth_repo.find_active(db, data.id_additional_technician, id_line) is None:
            raise BusinessRuleError(
                "El técnico de apoyo debe estar activo y autorizado en la línea del plan"
            )

    reinspection = Reinspection(
        id_intervention=id_intervention,
        reason=data.reason,
        id_additional_technician=data.id_additional_technician,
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


def get_reinspection(db: Session, user: User, id_reinspection: int) -> Reinspection:
    """Devuelve una reinspección si el usuario puede verla.

    Raises:
        NotFoundError: No existe.
        PermissionDeniedError: Un operario pide la de otro, o un técnico la de una línea donde no
            está autorizado.
    """
    reinspection = _require(db, id_reinspection)
    if user.occupation is Occupation.operator:
        if (
            user.operator is None
            or reinspection.intervention.id_operator != user.operator.id_operator
        ):
            raise PermissionDeniedError("Esta solicitud no es tuya")
    elif user.occupation is Occupation.technician:
        id_line = _line_of(db, reinspection.intervention.id_plan)
        if user.technician is None or (
            auth_repo.find_active(db, user.technician.id_technician, id_line) is None
        ):
            raise PermissionDeniedError("No estás autorizado en la línea de esta solicitud")
    return reinspection


def list_reinspections(
    db: Session,
    user: User,
    *,
    status: ReinspectionStatus | None,
    id_plan: int | None,
    limit: int,
    offset: int,
) -> tuple[Sequence[Reinspection], int]:
    """Lista las reinspecciones que el usuario puede ver, con filtros y paginación.

    Raises:
        PermissionDeniedError: El usuario no tiene el perfil que su rol exige.
    """
    id_operator = None
    authorized = None
    if user.occupation is Occupation.operator:
        if user.operator is None:
            raise PermissionDeniedError("El usuario no tiene perfil de operario")
        id_operator = user.operator.id_operator
    elif user.occupation is Occupation.technician:
        if user.technician is None:
            raise PermissionDeniedError("El usuario no tiene perfil de técnico")
        authorized = user.technician.id_technician
    return repo.list_reinspections(
        db,
        id_operator=id_operator,
        authorized_technician=authorized,
        status=status,
        id_plan=id_plan,
        limit=limit,
        offset=offset,
    )


def resolve_reinspection(
    db: Session, technician: Technician, id_reinspection: int, data: ReinspectionResolve
) -> Reinspection:
    """Resuelve una reinspección pendiente, registrando quién, cuándo y el resultado.

    Raises:
        NotFoundError: La reinspección no existe.
        PermissionDeniedError: El técnico no está autorizado en la línea del plan.
        ConflictError: La reinspección ya fue atendida.
    """
    reinspection = _require(db, id_reinspection)
    id_line = _line_of(db, reinspection.intervention.id_plan)
    if auth_repo.find_active(db, technician.id_technician, id_line) is None:
        raise PermissionDeniedError("No estás autorizado en la línea de esta solicitud")
    if reinspection.status is not ReinspectionStatus.pending:
        raise ConflictError("Esta reinspección ya fue atendida")
    reinspection.status = ReinspectionStatus.attended
    reinspection.id_resolver_technician = technician.id_technician
    reinspection.resolution_date = datetime.now(UTC)
    reinspection.manual_result = data.manual_result
    db.commit()
    return _require(db, id_reinspection)
