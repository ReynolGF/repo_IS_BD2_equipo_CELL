"""Generación de planes (RF9, RF10, RF11, RF12, RF14): del pedido del técnico al plan guardado."""

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, ConflictError, NotFoundError
from app.db.enums import DecisionRevision, PlanStatus, TaskType
from app.generators.plan_generator import (
    Candidate,
    GenerationError,
    GenerationParams,
    generate,
)
from app.generators.strategies import get_strategy
from app.models.infrastructure import ProductionLine
from app.models.plans import Plan, TaskPlanMembership
from app.models.users import Technician
from app.repositories import plans as repo
from app.schemas.plans import PlanGenerate
from app.services.authorization_policy import AuthorizationPolicy


def _check_origin_revision(db: Session, id_revision: int, id_line: int) -> None:
    """Valida que la revisión pueda originar un plan nuevo en esa línea.

    Raises:
        NotFoundError: La revisión no existe.
        BusinessRuleError: La revisión no pidió un plan nuevo o es de otra línea.
        ConflictError: Ya existe un plan nuevo creado a partir de esa revisión.
    """
    revision = repo.get_revision(db, id_revision)
    if revision is None:
        raise NotFoundError("Revisión no encontrada")
    if revision.decision is not DecisionRevision.request_new_plan:
        raise BusinessRuleError("Esa revisión aprobó el plan: no pidió un plan nuevo")
    if revision.plan.id_line != id_line:
        raise BusinessRuleError("La revisión corresponde a un plan de otra línea")
    if repo.revision_has_plan(db, id_revision):
        raise ConflictError("Ya existe un plan nuevo creado a partir de esa revisión")


def _load_candidates(db: Session, data: PlanGenerate) -> list[Candidate]:
    """Carga las tareas de la línea que pueden entrar en el plan.

    Si el técnico eligió tareas concretas, todas deben pertenecer a equipos de la línea.

    Raises:
        BusinessRuleError: Alguna tarea elegida no existe o no es de la línea.
    """
    tasks = repo.candidate_tasks(db, data.id_line, data.task_ids)
    if data.task_ids is not None:
        missing = sorted(set(data.task_ids) - {task.id_task for task in tasks})
        if missing:
            raise BusinessRuleError(
                f"Las tareas {missing} no existen o no corresponden a la línea del plan"
            )
    return [
        Candidate(task.id_task, task.id_equipment, task.type, task.criticality_level)
        for task in tasks
    ]


def generate_plan(db: Session, technician: Technician, data: PlanGenerate) -> Plan:
    """Genera un plan para una línea a nombre del técnico y lo guarda en una sola transacción.

    El plan queda en estado ``generated`` con los parámetros usados (los porcentajes ya
    redondeados) y las tareas elegidas. Puede usar tareas de cualquier técnico, siempre que sean
    de equipos de la línea (RF8).

    Raises:
        NotFoundError: La línea o la revisión de origen no existen.
        PermissionDeniedError: El técnico no puede generar planes en la línea.
        BusinessRuleError: Los parámetros no se pueden cumplir con las tareas disponibles, o la
            revisión de origen no es válida.
        ConflictError: La revisión de origen ya tiene un plan nuevo.
    """
    if db.get(ProductionLine, data.id_line) is None:
        raise NotFoundError("Línea no encontrada")
    AuthorizationPolicy(db).require_generate(technician.id_technician, data.id_line)
    if data.id_origin_revision is not None:
        _check_origin_revision(db, data.id_origin_revision, data.id_line)

    percentages = data.rounded_percentages
    params = GenerationParams(
        criticality=data.criticality_level,
        percentages=percentages,
        total=data.total_task_count,
        coverage=data.system_coverage,
    )
    try:
        selected = generate(_load_candidates(db, data), params, get_strategy(data.strategy))
    except GenerationError as error:
        raise BusinessRuleError(f"No se puede generar el plan: {error}") from None

    plan = Plan(
        status=PlanStatus.generated,
        criticality_level=data.criticality_level,
        preventive_percentage=percentages[TaskType.preventive],
        corrective_percentage=percentages[TaskType.corrective],
        predictive_percentage=percentages[TaskType.predictive],
        system_coverage=data.system_coverage,
        total_task_count=data.total_task_count,
        id_line=data.id_line,
        id_creator_technician=technician.id_technician,
        id_origin_revision=data.id_origin_revision,
    )
    plan.tasks = [TaskPlanMembership(id_task=candidate.id_task) for candidate in selected]
    db.add(plan)
    try:
        db.commit()
    except IntegrityError:
        # Dos técnicos usaron a la vez la misma revisión de origen: gana la restricción única.
        db.rollback()
        raise ConflictError("Ya existe un plan nuevo creado a partir de esa revisión") from None
    loaded = repo.get(db, plan.id_plan)
    assert loaded is not None  # recién creado en esta transacción
    return loaded
