"""Ejecución de los planes: intervenciones y cierre (RF19, RF20, RF16).

Reglas:

* Solo un operario que tenga asignado el plan registra intervenciones, y solo mientras el plan
  esté ``approved`` o ``in_execution``. La primera intervención pasa el plan a ``in_execution``.
* La tarea debe pertenecer al plan. Una tarea puede tener varias intervenciones (por ejemplo una
  parcial y luego una cumplida).
* La fecha y hora las pone el servidor (RF19).
* La ausencia de intervenciones nunca se interpreta como incumplimiento (RF20): no existe ninguna
  fila «implícita» ni se completa un plan automáticamente.
* Un plan ``in_execution`` se cierra explícitamente: lo puede hacer un operario que lo tenga
  asignado, el jefe de planta o el administrador.
"""

from collections.abc import Sequence

from sqlalchemy.orm import Session

from app.core.exceptions import (
    BusinessRuleError,
    ConflictError,
    NotFoundError,
    PermissionDeniedError,
)
from app.db.enums import Occupation, PlanStatus
from app.models.execution import Intervention
from app.models.plans import Plan, TaskPlanMembership
from app.models.users import Operator, User
from app.repositories import execution as repo
from app.repositories import plans as plans_repo
from app.schemas.execution import InterventionCreate
from app.services import plans as plans_service
from app.services.plan_states import transition

EXECUTABLE_STATES = frozenset({PlanStatus.approved, PlanStatus.in_execution})


def register_intervention(
    db: Session, operator: Operator, id_plan: int, data: InterventionCreate
) -> Intervention:
    """Registra una intervención del operario sobre una tarea del plan.

    Raises:
        NotFoundError: El plan no existe.
        PermissionDeniedError: El operario no tiene asignado el plan.
        ConflictError: El plan no está aprobado ni en ejecución.
        BusinessRuleError: La tarea no pertenece al plan.
    """
    plan = db.get(Plan, id_plan)
    if plan is None:
        raise NotFoundError("Plan no encontrado")
    if not repo.operator_is_assigned(db, operator.id_operator, id_plan):
        raise PermissionDeniedError("No tienes asignado este plan")
    if plan.status not in EXECUTABLE_STATES:
        raise ConflictError(
            f"El plan está «{plan.status.value}»: solo se registran intervenciones en planes "
            "aprobados o en ejecución"
        )
    if db.get(TaskPlanMembership, (id_plan, data.id_task)) is None:
        raise BusinessRuleError("La tarea no pertenece a este plan")

    if plan.status is PlanStatus.approved:
        transition(plan, PlanStatus.in_execution)
    intervention = Intervention(
        id_plan=id_plan,
        id_task=data.id_task,
        id_operator=operator.id_operator,
        result=data.result,
        observations=data.observations,
    )
    db.add(intervention)
    db.commit()
    created = repo.get_intervention(db, intervention.id_intervention)
    assert created is not None  # recién creada
    return created


def list_interventions(
    db: Session, user: User, id_plan: int, *, id_task: int | None = None
) -> Sequence[Intervention]:
    """Lista las intervenciones de un plan que el usuario puede ver.

    Un operario ve solo las suyas; técnicos de la línea, jefe y administrador ven todas.

    Raises:
        NotFoundError: El plan no existe.
        PermissionDeniedError: El usuario no puede ver el plan.
    """
    plans_service.get_plan(db, user, id_plan)  # comprueba existencia y permiso de lectura
    own = (
        user.operator.id_operator
        if user.occupation is Occupation.operator and user.operator
        else None
    )
    return repo.list_interventions(db, id_plan, id_operator=own, id_task=id_task)


def complete_plan(db: Session, user: User, id_plan: int) -> Plan:
    """Cierra un plan en ejecución.

    Raises:
        NotFoundError: El plan no existe.
        PermissionDeniedError: Un operario sin el plan asignado.
        ConflictError: El plan no está en ejecución.
    """
    plan = db.get(Plan, id_plan)
    if plan is None:
        raise NotFoundError("Plan no encontrado")
    if user.occupation is Occupation.operator and not (
        user.operator and repo.operator_is_assigned(db, user.operator.id_operator, id_plan)
    ):
        raise PermissionDeniedError("No tienes asignado este plan")
    transition(plan, PlanStatus.completed)
    db.commit()
    completed = plans_repo.get(db, id_plan)
    assert completed is not None
    return completed
