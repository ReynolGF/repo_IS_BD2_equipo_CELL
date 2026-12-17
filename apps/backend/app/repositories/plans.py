"""Acceso a datos de planes, validaciones y revisiones."""

from collections.abc import Sequence

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.db.enums import PlanStatus
from app.models.infrastructure import EquipmentLineMembership, LineAuthorization
from app.models.plans import Plan, Revision, TaskPlanMembership, Validation
from app.models.tasks import Task
from app.models.users import PlantManager, Technician

_SUMMARY = (
    joinedload(Plan.line),
    joinedload(Plan.creator_technician).joinedload(Technician.user),
    # Las asignaciones solo se usan para derivar ``is_assigned`` en PlanRead.
    selectinload(Plan.assignments),
)
_DETAIL = (
    *_SUMMARY,
    selectinload(Plan.tasks)
    .joinedload(TaskPlanMembership.task)
    .options(
        joinedload(Task.equipment),
        joinedload(Task.creator_technician).joinedload(Technician.user),
    ),
    selectinload(Plan.validations).joinedload(Validation.technician).joinedload(Technician.user),
    selectinload(Plan.revisions).joinedload(Revision.manager).joinedload(PlantManager.user),
)


def get(db: Session, id_plan: int) -> Plan | None:
    """Devuelve el plan con todo lo necesario para su detalle, o ``None`` si no existe."""
    return db.scalar(
        select(Plan)
        .where(Plan.id_plan == id_plan)
        .options(*_DETAIL)
        .execution_options(populate_existing=True)
    )


def list_plans(
    db: Session,
    *,
    id_line: int | None = None,
    status: PlanStatus | None = None,
    id_creator: int | None = None,
    authorized_technician: int | None = None,
    limit: int,
    offset: int,
) -> tuple[Sequence[Plan], int]:
    """Lista planes con filtros y paginación, del más reciente al más antiguo.

    Args:
        db: Sesión de base de datos.
        id_line: Solo los planes de esa línea.
        status: Solo los planes en ese estado.
        id_creator: Solo los creados por ese técnico.
        authorized_technician: Si se indica, solo los planes de líneas donde ese técnico tiene
            alguna autorización.
        limit: Máximo de resultados.
        offset: Resultados a saltar.
    """
    conditions: list[ColumnElement[bool]] = []
    if id_line is not None:
        conditions.append(Plan.id_line == id_line)
    if status is not None:
        conditions.append(Plan.status == status)
    if id_creator is not None:
        conditions.append(Plan.id_creator_technician == id_creator)
    if authorized_technician is not None:
        conditions.append(
            Plan.id_line.in_(
                select(LineAuthorization.id_line).where(
                    LineAuthorization.id_technician == authorized_technician
                )
            )
        )
    total = db.scalar(select(func.count()).select_from(Plan).where(*conditions)) or 0
    plans = db.scalars(
        select(Plan)
        .where(*conditions)
        .options(*_SUMMARY)
        .order_by(Plan.creation_date.desc(), Plan.id_plan.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    return plans, total


def candidate_tasks(
    db: Session, id_line: int, task_ids: Sequence[int] | None = None
) -> Sequence[Task]:
    """Tareas de los equipos de la línea (de cualquier técnico), opcionalmente solo las dadas."""
    statement = select(Task).where(
        Task.id_equipment.in_(
            select(EquipmentLineMembership.id_equipment).where(
                EquipmentLineMembership.id_line == id_line
            )
        )
    )
    if task_ids is not None:
        statement = statement.where(Task.id_task.in_(task_ids))
    return db.scalars(statement.order_by(Task.id_task)).all()


def get_revision(db: Session, id_revision: int) -> Revision | None:
    """Devuelve la revisión con su plan, o ``None`` si no existe."""
    return db.scalar(
        select(Revision)
        .where(Revision.id_revision == id_revision)
        .options(joinedload(Revision.plan))
    )


def revision_has_plan(db: Session, id_revision: int) -> bool:
    """Indica si ya existe un plan nuevo creado a partir de esa revisión."""
    return db.scalar(select(Plan.id_plan).where(Plan.id_origin_revision == id_revision)) is not None
