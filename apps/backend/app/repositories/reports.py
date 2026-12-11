"""Consultas de agregación de los reportes (RF25 a RF32).

Aquí solo hay SQL: las reglas de negocio (equilibrio, correlación, ranking) viven en
``app.services.reports``. Una intervención pertenece a la línea de su plan, y un plan solo se
ejecuta cuando está aprobado, así que no hace falta filtrar por estado salvo donde se indica.
"""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.db.enums import Criticality, InterventionResult, PlanStatus
from app.models.execution import Intervention, Reinspection
from app.models.infrastructure import EquipmentSystem, ProductionLine
from app.models.plans import Plan, TaskPlanMembership, Validation
from app.models.tasks import Task
from app.models.users import Operator, Technician, User

# Planes "finales": los que ya pasaron la revisión del jefe de planta.
FINAL_STATUSES = (PlanStatus.approved, PlanStatus.in_execution, PlanStatus.completed)

_FULFILLED = Intervention.result == InterventionResult.fulfilled
_CRITICALITY_SCORE = case(
    (Task.criticality_level == Criticality.low, 1),
    (Task.criticality_level == Criticality.medium, 2),
    else_=3,
)
_FULFILLED_SCORE = case((_FULFILLED, 1), else_=0)

# Filas con columnas heterogéneas: los servicios acceden a ellas por nombre de columna.
Rows = Sequence[Any]


def plans_of_line(db: Session, id_line: int) -> Rows:
    """RF26: planes de una línea con su creador, fecha y parámetros de generación."""
    return db.execute(
        select(
            Plan.id_plan,
            Plan.creation_date,
            Plan.status,
            User.name.label("creator"),
            Plan.criticality_level,
            Plan.preventive_percentage,
            Plan.corrective_percentage,
            Plan.predictive_percentage,
            Plan.system_coverage,
            Plan.total_task_count,
        )
        .join(Technician, Technician.id_technician == Plan.id_creator_technician)
        .join(User, User.id_user == Technician.id_user)
        .where(Plan.id_line == id_line)
        .order_by(Plan.creation_date.desc(), Plan.id_plan.desc())
    ).all()


def most_executed_tasks(db: Session, id_line: int, limit: int) -> Rows:
    """RF27: tareas con más intervenciones en los planes finales de una línea."""
    return db.execute(
        select(
            Task.id_task,
            Task.description,
            Task.type,
            Task.criticality_level,
            EquipmentSystem.name.label("system"),
            func.count(Intervention.id_intervention).label("executions"),
            func.count(Intervention.id_intervention).filter(_FULFILLED).label("fulfilled"),
        )
        .select_from(Intervention)
        .join(Plan, Plan.id_plan == Intervention.id_plan)
        .join(Task, Task.id_task == Intervention.id_task)
        .join(EquipmentSystem, EquipmentSystem.id_equipment == Task.id_equipment)
        .where(Plan.id_line == id_line, Plan.status.in_(FINAL_STATUSES))
        .group_by(Task.id_task, EquipmentSystem.id_equipment)
        .order_by(func.count(Intervention.id_intervention).desc(), Task.id_task)
        .limit(limit)
    ).all()


def validations_by_reviewer(db: Session, id_technician: int, line_ids: Sequence[int]) -> Rows:
    """RF28: validaciones hechas por un técnico en las líneas indicadas."""
    return db.execute(
        select(
            Plan.id_plan,
            ProductionLine.name.label("line"),
            Plan.status,
            Validation.validation_date,
            Validation.observations,
        )
        .join(Plan, Plan.id_plan == Validation.id_plan)
        .join(ProductionLine, ProductionLine.id_line == Plan.id_line)
        .where(Validation.id_technician == id_technician, Plan.id_line.in_(line_ids))
        .order_by(Validation.validation_date.desc(), Validation.id_validation.desc())
    ).all()


def operator_performance_in_plan(db: Session, id_plan: int) -> Rows:
    """RF29: intervenciones y cumplidas por operario y criticidad dentro de un plan."""
    return db.execute(
        select(
            Operator.id_operator,
            User.name.label("operator"),
            Task.criticality_level,
            func.count(Intervention.id_intervention).label("interventions"),
            func.count(Intervention.id_intervention).filter(_FULFILLED).label("fulfilled"),
        )
        .select_from(Intervention)
        .join(Operator, Operator.id_operator == Intervention.id_operator)
        .join(User, User.id_user == Operator.id_user)
        .join(Task, Task.id_task == Intervention.id_task)
        .where(Intervention.id_plan == id_plan)
        .group_by(Operator.id_operator, User.name, Task.criticality_level)
        .order_by(User.name, Operator.id_operator)
    ).all()


def plan_composition(db: Session, line_ids: Sequence[int]) -> Rows:
    """RF30: tareas de cada plan de las líneas, agrupadas por tipo, criticidad y sistema."""
    return db.execute(
        select(
            Plan.id_plan,
            Plan.id_line,
            Task.type,
            Task.criticality_level,
            EquipmentSystem.id_equipment,
            EquipmentSystem.name.label("system"),
            func.count().label("tasks"),
        )
        .select_from(TaskPlanMembership)
        .join(Plan, Plan.id_plan == TaskPlanMembership.id_plan)
        .join(Task, Task.id_task == TaskPlanMembership.id_task)
        .join(EquipmentSystem, EquipmentSystem.id_equipment == Task.id_equipment)
        .where(Plan.id_line.in_(line_ids))
        .group_by(Plan.id_plan, Task.type, Task.criticality_level, EquipmentSystem.id_equipment)
    ).all()


def plans_in_lines(db: Session, line_ids: Sequence[int], *, only_final: bool) -> Rows:
    """RF30: planes de las líneas con sus parámetros de generación."""
    statement = (
        select(
            Plan.id_plan,
            Plan.id_line,
            ProductionLine.name.label("line"),
            Plan.status,
            Plan.preventive_percentage,
            Plan.corrective_percentage,
            Plan.predictive_percentage,
            Plan.system_coverage,
            Plan.total_task_count,
        )
        .join(ProductionLine, ProductionLine.id_line == Plan.id_line)
        .where(Plan.id_line.in_(line_ids))
        .order_by(ProductionLine.name, Plan.id_plan)
    )
    if only_final:
        statement = statement.where(Plan.status.in_(FINAL_STATUSES))
    return db.execute(statement).all()


def performance_by_criticality(db: Session, line_ids: Sequence[int]) -> Rows:
    """RF31: intervenciones y cumplidas por línea y criticidad de la tarea."""
    return db.execute(
        select(
            Plan.id_line,
            ProductionLine.name.label("line"),
            Task.criticality_level,
            func.count(Intervention.id_intervention).label("interventions"),
            func.count(Intervention.id_intervention).filter(_FULFILLED).label("fulfilled"),
        )
        .select_from(Intervention)
        .join(Plan, Plan.id_plan == Intervention.id_plan)
        .join(ProductionLine, ProductionLine.id_line == Plan.id_line)
        .join(Task, Task.id_task == Intervention.id_task)
        .where(Plan.id_line.in_(line_ids))
        .group_by(Plan.id_line, ProductionLine.name, Task.criticality_level)
        .order_by(ProductionLine.name)
    ).all()


def criticality_correlation(db: Session, line_ids: Sequence[int]) -> Rows:
    """RF31: coeficiente de Pearson por línea entre criticidad (1 a 3) y cumplimiento (0 o 1).

    ``corr`` de PostgreSQL devuelve ``NULL`` si no hay variación en alguna de las dos variables.
    """
    return db.execute(
        select(
            Plan.id_line,
            func.count(Intervention.id_intervention).label("interventions"),
            func.corr(_FULFILLED_SCORE, _CRITICALITY_SCORE).label("coefficient"),
        )
        .select_from(Intervention)
        .join(Plan, Plan.id_plan == Intervention.id_plan)
        .join(Task, Task.id_task == Intervention.id_task)
        .where(Plan.id_line.in_(line_ids))
        .group_by(Plan.id_line)
    ).all()


def task_compliance(db: Session, line_ids: Sequence[int]) -> Rows:
    """RF31: por tarea y línea, intervenciones y cumplidas, con el técnico que creó la tarea."""
    return db.execute(
        select(
            Plan.id_line,
            ProductionLine.name.label("line"),
            Task.id_task,
            Task.description,
            Task.type,
            Task.criticality_level,
            EquipmentSystem.name.label("system"),
            User.name.label("creator"),
            func.count(Intervention.id_intervention).label("interventions"),
            func.count(Intervention.id_intervention).filter(_FULFILLED).label("fulfilled"),
        )
        .select_from(Intervention)
        .join(Plan, Plan.id_plan == Intervention.id_plan)
        .join(ProductionLine, ProductionLine.id_line == Plan.id_line)
        .join(Task, Task.id_task == Intervention.id_task)
        .join(EquipmentSystem, EquipmentSystem.id_equipment == Task.id_equipment)
        .join(Technician, Technician.id_technician == Task.id_creator_technician)
        .join(User, User.id_user == Technician.id_user)
        .where(Plan.id_line.in_(line_ids))
        .group_by(
            Plan.id_line,
            ProductionLine.name,
            Task.id_task,
            EquipmentSystem.id_equipment,
            User.id_user,
        )
    ).all()


def operator_compliance_by_line(db: Session, line_ids: Sequence[int]) -> Rows:
    """RF32: intervenciones y cumplidas por línea y operario, con su turno."""
    return db.execute(
        select(
            Plan.id_line,
            ProductionLine.name.label("line"),
            Operator.id_operator,
            User.name.label("operator"),
            Operator.shift,
            func.count(Intervention.id_intervention).label("interventions"),
            func.count(Intervention.id_intervention).filter(_FULFILLED).label("fulfilled"),
        )
        .select_from(Intervention)
        .join(Plan, Plan.id_plan == Intervention.id_plan)
        .join(ProductionLine, ProductionLine.id_line == Plan.id_line)
        .join(Operator, Operator.id_operator == Intervention.id_operator)
        .join(User, User.id_user == Operator.id_user)
        .where(Plan.id_line.in_(line_ids))
        .group_by(Plan.id_line, ProductionLine.name, Operator.id_operator, User.name)
    ).all()


def reinspections_by_operator(db: Session, line_ids: Sequence[int]) -> Rows:
    """RF32: reinspecciones solicitadas por cada operario en cada línea."""
    return db.execute(
        select(
            Plan.id_line,
            Intervention.id_operator,
            func.count(Reinspection.id_reinspection).label("reinspections"),
        )
        .select_from(Reinspection)
        .join(Intervention, Intervention.id_intervention == Reinspection.id_intervention)
        .join(Plan, Plan.id_plan == Intervention.id_plan)
        .where(Plan.id_line.in_(line_ids))
        .group_by(Plan.id_line, Intervention.id_operator)
    ).all()
