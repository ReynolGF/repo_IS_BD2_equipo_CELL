"""Acceso a datos de asignaciones, intervenciones y reinspecciones."""

from collections.abc import Sequence
from datetime import date

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.db.enums import ReinspectionStatus
from app.models.execution import Intervention, Reinspection
from app.models.infrastructure import LineAuthorization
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


def list_assignments_of_operator(
    db: Session, id_operator: int, *, from_date: date | None = None
) -> Sequence[PlanOperatorAssignment]:
    """Lista las asignaciones de un operario con su plan, su línea y su creador cargados."""
    statement = (
        select(PlanOperatorAssignment)
        .where(PlanOperatorAssignment.id_operator == id_operator)
        .options(
            joinedload(PlanOperatorAssignment.plan).options(
                joinedload(Plan.line),
                joinedload(Plan.creator_technician).joinedload(Technician.user),
                selectinload(Plan.assignments),
            )
        )
        .order_by(PlanOperatorAssignment.assignment_date, PlanOperatorAssignment.id_plan)
    )
    if from_date is not None:
        statement = statement.where(PlanOperatorAssignment.assignment_date >= from_date)
    return db.scalars(statement).all()


def operator_is_assigned(db: Session, id_operator: int, id_plan: int) -> bool:
    """Indica si el operario tiene asignado el plan en alguna fecha."""
    return (
        db.scalar(
            select(PlanOperatorAssignment.id_plan).where(
                PlanOperatorAssignment.id_operator == id_operator,
                PlanOperatorAssignment.id_plan == id_plan,
            )
        )
        is not None
    )


# --- Intervenciones ---------------------------------------------------------------------------

_INTERVENTION_EAGER = (
    joinedload(Intervention.task),
    joinedload(Intervention.operator).joinedload(Operator.user),
)


def get_intervention(db: Session, id_intervention: int) -> Intervention | None:
    """Devuelve la intervención con su tarea y su operario, o ``None`` si no existe."""
    return db.scalar(
        select(Intervention)
        .where(Intervention.id_intervention == id_intervention)
        .options(*_INTERVENTION_EAGER)
        .execution_options(populate_existing=True)
    )


def list_interventions(
    db: Session, id_plan: int, *, id_operator: int | None = None, id_task: int | None = None
) -> Sequence[Intervention]:
    """Lista las intervenciones de un plan, de la más antigua a la más reciente."""
    statement = select(Intervention).where(Intervention.id_plan == id_plan)
    if id_operator is not None:
        statement = statement.where(Intervention.id_operator == id_operator)
    if id_task is not None:
        statement = statement.where(Intervention.id_task == id_task)
    return db.scalars(
        statement.options(*_INTERVENTION_EAGER).order_by(
            Intervention.occurred_at, Intervention.id_intervention
        )
    ).all()


# --- Reinspecciones ---------------------------------------------------------------------------

_REINSPECTION_EAGER = (
    joinedload(Reinspection.intervention).options(
        joinedload(Intervention.task),
        joinedload(Intervention.operator).joinedload(Operator.user),
    ),
    joinedload(Reinspection.additional_technician).joinedload(Technician.user),
    joinedload(Reinspection.resolver_technician).joinedload(Technician.user),
)


def get_reinspection(db: Session, id_reinspection: int) -> Reinspection | None:
    """Devuelve la reinspección con todo lo necesario para mostrarla, o ``None`` si no existe."""
    return db.scalar(
        select(Reinspection)
        .where(Reinspection.id_reinspection == id_reinspection)
        .options(*_REINSPECTION_EAGER)
        .execution_options(populate_existing=True)
    )


def has_pending_reinspection(db: Session, id_intervention: int) -> bool:
    """Indica si la intervención ya tiene una reinspección pendiente."""
    return (
        db.scalar(
            select(Reinspection.id_reinspection).where(
                Reinspection.id_intervention == id_intervention,
                Reinspection.status == ReinspectionStatus.pending,
            )
        )
        is not None
    )


def list_reinspections(
    db: Session,
    *,
    id_operator: int | None = None,
    authorized_technician: int | None = None,
    status: ReinspectionStatus | None = None,
    id_plan: int | None = None,
    limit: int,
    offset: int,
) -> tuple[Sequence[Reinspection], int]:
    """Lista reinspecciones con filtros y paginación, de la más reciente a la más antigua.

    Args:
        db: Sesión de base de datos.
        id_operator: Solo las de intervenciones de ese operario.
        authorized_technician: Solo las de planes de líneas donde ese técnico tiene alguna
            autorización.
        status: Solo las que están en ese estado.
        id_plan: Solo las de intervenciones de ese plan.
        limit: Máximo de resultados.
        offset: Resultados a saltar.
    """
    conditions: list[ColumnElement[bool]] = []
    if id_operator is not None:
        conditions.append(Intervention.id_operator == id_operator)
    if authorized_technician is not None:
        conditions.append(
            Intervention.id_plan.in_(
                select(Plan.id_plan)
                .join(LineAuthorization, LineAuthorization.id_line == Plan.id_line)
                .where(LineAuthorization.id_technician == authorized_technician)
            )
        )
    if status is not None:
        conditions.append(Reinspection.status == status)
    if id_plan is not None:
        conditions.append(Intervention.id_plan == id_plan)

    base = (
        select(Reinspection)
        .join(Intervention, Intervention.id_intervention == Reinspection.id_intervention)
        .where(*conditions)
    )
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    reinspections = (
        db.scalars(
            base.options(*_REINSPECTION_EAGER)
            .order_by(Reinspection.request_date.desc(), Reinspection.id_reinspection.desc())
            .limit(limit)
            .offset(offset)
        )
        .unique()
        .all()
    )
    return reinspections, total
