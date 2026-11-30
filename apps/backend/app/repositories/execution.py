"""Acceso a datos de asignaciones, intervenciones y reinspecciones."""

from collections.abc import Sequence
from datetime import date

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session, joinedload

from app.models.plans import Plan, PlanOperatorAssignment
from app.models.users import Operator, Technician
# --- Asignaciones -----------------------------------------------------------------------------

_ASSIGNMENT_WITH_OPERATOR = (joinedload(PlanOperatorAssignment.operator).joinedload(Operator.user),)


def get_assignment(
    db: Session, id_operator: int, assignment_date: date
) -> PlanOperatorAssignment | None:
    """Devuelve la asignación de un operario en una fecha, o ``None`` si no tiene."""
    return db.scalar(
        select(PlanOperatorAssignment)
        .where(
            PlanOperatorAssignment.id_operator == id_operator,
            PlanOperatorAssignment.assignment_date == assignment_date,
        )
        .options(*_ASSIGNMENT_WITH_OPERATOR)
        .execution_options(populate_existing=True)
    )


def list_assignments_of_plan(db: Session, id_plan: int) -> Sequence[PlanOperatorAssignment]:
    """Lista las asignaciones de un plan, por fecha y operario."""
    return db.scalars(
        select(PlanOperatorAssignment)
        .where(PlanOperatorAssignment.id_plan == id_plan)
        .options(*_ASSIGNMENT_WITH_OPERATOR)
        .order_by(PlanOperatorAssignment.assignment_date, PlanOperatorAssignment.id_operator)
    ).all()
