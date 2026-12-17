"""Asignación de planes a operarios y consulta de los planes de un operario (RF17, RF18).

Reglas:

* Solo se asignan planes ``approved`` o ``in_execution``.
* El operario debe estar activo y trabajar en la línea del plan (``line_assignment``).
* Un operario no puede recibir dos planes en la misma fecha: lo impide la clave primaria de
  ``plan_operator_assignment`` y aquí se informa con un 409 que dice cuál es el plan en conflicto.
  Evitarlo al asignar es responsabilidad del administrador.
* Un plan se puede asignar a varios operarios y en varias fechas.
"""

from collections.abc import Sequence
from datetime import date

from sqlalchemy import delete
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, ConflictError, NotFoundError
from app.db.enums import PlanStatus
from app.models.infrastructure import LineAssignment, ProductionLine
from app.models.plans import Plan, PlanOperatorAssignment
from app.models.users import Operator
from app.repositories import execution as repo
from app.schemas.execution import AssignmentCreate, OperatorPlanItem
from app.schemas.plans import PlanRead
from app.services.plan_states import FINAL_STATES

ASSIGNABLE_STATES = frozenset({PlanStatus.approved, PlanStatus.in_execution})


def _require_plan(db: Session, id_plan: int) -> Plan:
    """Devuelve el plan o lanza ``NotFoundError``."""
    plan = db.get(Plan, id_plan)
    if plan is None:
        raise NotFoundError("Plan no encontrado")
    return plan


def list_for_plan(db: Session, id_plan: int) -> Sequence[PlanOperatorAssignment]:
    """Lista las asignaciones de un plan.

    Raises:
        NotFoundError: El plan no existe.
    """
    _require_plan(db, id_plan)
    return repo.list_assignments_of_plan(db, id_plan)


def assign(db: Session, id_plan: int, data: AssignmentCreate) -> PlanOperatorAssignment:
    """Asigna el plan a un operario en una fecha (idempotente si ya estaba así).

    Raises:
        NotFoundError: El plan o el operario no existen.
        ConflictError: El plan no es asignable en su estado, o el operario ya tiene otro plan
            asignado en esa fecha.
        BusinessRuleError: El operario está desactivado o no trabaja en la línea del plan.
    """
    plan = _require_plan(db, id_plan)
    if plan.status not in ASSIGNABLE_STATES:
        raise ConflictError(
            f"Solo se asignan planes aprobados o en ejecución; este está «{plan.status.value}»"
        )
    operator = db.get(Operator, data.id_operator)
    if operator is None:
        raise NotFoundError("Operario no encontrado")
    if not operator.user.is_active:
        raise BusinessRuleError(
            "No se puede asignar un plan a un operario con la cuenta desactivada"
        )
    if db.get(LineAssignment, (data.id_operator, plan.id_line)) is None:
        raise BusinessRuleError("El operario no trabaja en la línea de este plan")

    existing = repo.get_assignment(db, data.id_operator, data.assignment_date)
    if existing is not None:
        if existing.id_plan == id_plan:
            return existing
        raise ConflictError(
            f"El operario ya tiene asignado el plan {existing.id_plan} el {data.assignment_date}"
        )
    db.add(
        PlanOperatorAssignment(
            id_operator=data.id_operator, assignment_date=data.assignment_date, id_plan=id_plan
        )
    )
    try:
        db.commit()
    except IntegrityError:
        # Dos asignaciones simultáneas: gana la clave primaria de la base de datos.
        db.rollback()
        raise ConflictError("El operario ya tiene un plan asignado en esa fecha") from None
    created = repo.get_assignment(db, data.id_operator, data.assignment_date)
    assert created is not None  # recién creada
    return created


def unassign(db: Session, id_plan: int, id_operator: int, assignment_date: date) -> None:
    """Quita la asignación de un plan a un operario en una fecha.

    Raises:
        NotFoundError: El plan no existe o esa asignación no existe.
        ConflictError: El plan está en un estado final (``rejected`` o ``completed``).
    """
    plan = _require_plan(db, id_plan)
    assignment = repo.get_assignment(db, id_operator, assignment_date)
    if assignment is None or assignment.id_plan != id_plan:
        raise NotFoundError("Esa asignación no existe")
    if plan.status in FINAL_STATES:
        raise ConflictError(
            f"El plan está «{plan.status.value}»: sus asignaciones ya no se pueden cambiar"
        )
    db.execute(
        delete(PlanOperatorAssignment).where(
            PlanOperatorAssignment.id_operator == id_operator,
            PlanOperatorAssignment.assignment_date == assignment_date,
        )
    )
    db.commit()


def plans_by_line(
    db: Session, operator: Operator, *, from_date: date | None = None
) -> list[tuple[ProductionLine, list[OperatorPlanItem]]]:
    """Agrupa por línea (orden alfabético) los planes asignados al operario (RF18).

    Dentro de cada línea, los planes van por fecha de asignación.
    """
    groups: dict[int, tuple[ProductionLine, list[OperatorPlanItem]]] = {}
    for assignment in repo.list_assignments_of_operator(
        db, operator.id_operator, from_date=from_date
    ):
        plan = assignment.plan
        _, items = groups.setdefault(plan.id_line, (plan.line, []))
        items.append(
            OperatorPlanItem(
                assignment_date=assignment.assignment_date, plan=PlanRead.from_plan(plan)
            )
        )
    return sorted(groups.values(), key=lambda group: (group[0].name, group[0].id_line))
