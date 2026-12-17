"""Consulta, validación y revisión de planes (RF12, RF13, RF14, RF15, RF16).

Reglas:

* Un técnico ve los planes de las líneas donde tiene alguna autorización (RF12); el jefe de
  planta y el administrador ven todos.
* Solo un plan ``generated`` se puede validar, y solo un técnico con ``can_validate`` en la línea
  (RF15). Cualquier técnico habilitado puede validar, incluido quien creó el plan. Una
  validación pasa el plan a ``validated``, así que cada plan tiene una sola.
* Solo un plan ``validated`` se puede revisar. El jefe aprueba (``approved``) o pide un plan
  nuevo con criterios (``rejected``) (RF13, RF14). Cada plan tiene una sola revisión.
* Rechazar un plan desasigna a todos sus operarios y lo deja como registro inmutable.
"""

from collections.abc import Sequence

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.db.enums import DecisionRevision, Occupation, PlanStatus
from app.models.plans import Plan, PlanOperatorAssignment, Revision, Validation
from app.models.users import PlantManager, Technician, User
from app.repositories import authorizations as auth_repo
from app.repositories import execution as exec_repo
from app.repositories import plans as repo
from app.schemas.plans import RevisionCreate, ValidationCreate
from app.services.authorization_policy import AuthorizationPolicy
from app.services.plan_states import transition


def _require_plan(db: Session, id_plan: int) -> Plan:
    """Devuelve el plan o lanza ``NotFoundError``."""
    plan = repo.get(db, id_plan)
    if plan is None:
        raise NotFoundError("Plan no encontrado")
    return plan


def get_plan(db: Session, user: User, id_plan: int) -> Plan:
    """Devuelve un plan con su detalle si el usuario puede verlo.

    Raises:
        NotFoundError: El plan no existe.
        PermissionDeniedError: Un técnico sin autorización en la línea del plan, o un operario
            que no tiene asignado el plan.
    """
    plan = _require_plan(db, id_plan)
    if user.occupation is Occupation.operator:
        operator = user.operator
        if operator is None or not exec_repo.operator_is_assigned(
            db, operator.id_operator, id_plan
        ):
            raise PermissionDeniedError("No tienes asignado este plan")
    elif user.occupation is Occupation.technician:
        technician = user.technician
        if technician is None or (
            auth_repo.find_active(db, technician.id_technician, plan.id_line) is None
        ):
            raise PermissionDeniedError("No estás autorizado en la línea de este plan")
    return plan


def list_plans(
    db: Session,
    user: User,
    *,
    id_line: int | None,
    status: PlanStatus | None,
    id_creator: int | None,
    limit: int,
    offset: int,
) -> tuple[Sequence[Plan], int]:
    """Lista los planes que el usuario puede ver.

    Raises:
        PermissionDeniedError: Un técnico pide una línea donde no está autorizado.
    """
    authorized = None
    if user.occupation is Occupation.technician:
        technician = user.technician
        if technician is None:
            raise PermissionDeniedError("El usuario no tiene perfil de técnico")
        authorized = technician.id_technician
        if id_line is not None and auth_repo.find_active(db, authorized, id_line) is None:
            raise PermissionDeniedError("No estás autorizado en esta línea")
    return repo.list_plans(
        db,
        id_line=id_line,
        status=status,
        id_creator=id_creator,
        authorized_technician=authorized,
        limit=limit,
        offset=offset,
    )


def validate_plan(
    db: Session, technician: Technician, id_plan: int, data: ValidationCreate
) -> Plan:
    """Registra la validación de un plan por un técnico habilitado en su línea.

    Raises:
        NotFoundError: El plan no existe.
        PermissionDeniedError: El técnico no puede validar en la línea del plan.
        ConflictError: El plan no está en estado ``generated``.
    """
    plan = _require_plan(db, id_plan)
    AuthorizationPolicy(db).require_validate(technician.id_technician, plan.id_line)
    transition(plan, PlanStatus.validated)
    db.add(
        Validation(
            id_plan=plan.id_plan,
            id_technician=technician.id_technician,
            observations=data.observations,
        )
    )
    db.commit()
    return _require_plan(db, id_plan)


def review_plan(db: Session, manager: PlantManager, id_plan: int, data: RevisionCreate) -> Plan:
    """Registra la revisión del jefe de planta: aprobar el plan o pedir uno nuevo.

    Al pedir un plan nuevo, el plan pasa a ``rejected`` y se desasigna a todos sus operarios; el
    plan se conserva como registro. El plan nuevo lo genera un técnico con
    ``POST /plans/generate`` indicando ``id_origin_revision``.

    Raises:
        NotFoundError: El plan no existe.
        ConflictError: El plan no está en estado ``validated``.
    """
    plan = _require_plan(db, id_plan)
    approved = data.decision is DecisionRevision.approve
    transition(plan, PlanStatus.approved if approved else PlanStatus.rejected)
    db.add(
        Revision(
            id_plan=plan.id_plan,
            id_manager=manager.id_manager,
            decision=data.decision,
            observations=data.observations,
            new_generation_criteria=data.new_generation_criteria,
        )
    )
    if not approved:
        db.execute(delete(PlanOperatorAssignment).where(PlanOperatorAssignment.id_plan == id_plan))
    db.commit()
    return _require_plan(db, id_plan)
