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
