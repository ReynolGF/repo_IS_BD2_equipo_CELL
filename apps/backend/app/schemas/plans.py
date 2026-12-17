"""Esquemas de planes de mantenimiento, validaciones y revisiones (RF9 a RF16)."""

from datetime import datetime
from typing import Annotated, Literal, Self

from pydantic import BaseModel, Field, StringConstraints, field_validator, model_validator

from app.core.text import clean_text
from app.db.enums import Criticality, DecisionRevision, PlanStatus, TaskType
from app.generators.plan_generator import round_half_up
from app.models.plans import Plan, Revision, Validation
from app.schemas.tasks import TaskRead

MAX_TOTAL_TASKS = 500
SUM_MIN, SUM_MAX = 99, 101  # suma permitida de los porcentajes ya redondeados

Observations = Annotated[str, StringConstraints(max_length=1000)]
Percentage = Annotated[float, Field(ge=0, le=100)]


def _clean_optional(value: str | None) -> str | None:
    """Limpia un texto opcional; si queda vacío se guarda como ausente."""
    return (clean_text(value) or None) if value is not None else None


class PlanGenerate(BaseModel):
    """Parámetros para generar un plan automáticamente (RF9, RF10).

    Los porcentajes admiten decimales: se redondean al entero más cercano (los empates suben) y
    la suma de los tres enteros resultantes debe estar entre 99 y 101.
    """

    id_line: int
    criticality_level: Criticality
    preventive_percentage: Percentage
    corrective_percentage: Percentage
    predictive_percentage: Percentage
    system_coverage: int = Field(ge=1, description="Número de equipos distintos que cubre")
    total_task_count: int = Field(ge=1, le=MAX_TOTAL_TASKS)
    id_origin_revision: int | None = Field(
        default=None, description="Revisión del jefe de planta que pidió este plan nuevo"
    )
    task_ids: list[int] | None = Field(
        default=None,
        min_length=1,
        description="Si se indica, el plan se arma solo con estas tareas (RF9)",
    )
    strategy: Literal["proximity", "most_critical"] = Field(
        default="proximity", description="Criterio para preferir tareas por criticidad"
    )

    @property
    def rounded_percentages(self) -> dict[TaskType, int]:
        """Porcentajes redondeados al entero más cercano, por tipo."""
        return {
            TaskType.preventive: round_half_up(self.preventive_percentage),
            TaskType.corrective: round_half_up(self.corrective_percentage),
            TaskType.predictive: round_half_up(self.predictive_percentage),
        }

    @model_validator(mode="after")
    def _check_consistency(self) -> Self:
        """Valida la suma de porcentajes redondeados y que la cobertura quepa en el total."""
        total = sum(self.rounded_percentages.values())
        if not SUM_MIN <= total <= SUM_MAX:
            raise ValueError(
                f"Los porcentajes redondeados suman {total}; deben sumar entre {SUM_MIN} y "
                f"{SUM_MAX}"
            )
        if self.system_coverage > self.total_task_count:
            raise ValueError("La cobertura no puede superar la cantidad total de tareas")
        if self.task_ids is not None and len(set(self.task_ids)) != len(self.task_ids):
            raise ValueError("Hay tareas repetidas en task_ids")
        return self


class ValidationCreate(BaseModel):
    """Datos para validar un plan (RF15)."""

    observations: Observations | None = None

    _clean = field_validator("observations")(_clean_optional)


class RevisionCreate(BaseModel):
    """Datos de la revisión de un plan por el jefe de planta (RF13, RF14)."""

    decision: DecisionRevision
    observations: Observations | None = None
    new_generation_criteria: Annotated[str, StringConstraints(max_length=2000)] | None = None

    _clean = field_validator("observations", "new_generation_criteria")(_clean_optional)

    @model_validator(mode="after")
    def _criteria_match_decision(self) -> Self:
        """Exige criterios al pedir un plan nuevo y los prohíbe al aprobar."""
        if self.decision is DecisionRevision.request_new_plan:
            if not self.new_generation_criteria:
                raise ValueError("Indique los criterios con los que debe elaborarse el plan nuevo")
        elif self.new_generation_criteria:
            raise ValueError("Los criterios solo se indican al pedir un plan nuevo")
        return self


class ValidationRead(BaseModel):
    """Validación de un plan."""

    id_validation: int
    validation_date: datetime
    observations: str | None
    id_technician: int
    technician_name: str

    @classmethod
    def from_validation(cls, validation: Validation) -> Self:
        """Construye la respuesta a partir del modelo."""
        return cls(
            id_validation=validation.id_validation,
            validation_date=validation.validation_date,
            observations=validation.observations,
            id_technician=validation.id_technician,
            technician_name=validation.technician.user.name,
        )


class RevisionRead(BaseModel):
    """Revisión de un plan."""

    id_revision: int
    revision_date: datetime
    observations: str | None
    decision: DecisionRevision
    new_generation_criteria: str | None
    id_manager: int
    manager_name: str

    @classmethod
    def from_revision(cls, revision: Revision) -> Self:
        """Construye la respuesta a partir del modelo."""
        return cls(
            id_revision=revision.id_revision,
            revision_date=revision.revision_date,
            observations=revision.observations,
            decision=revision.decision,
            new_generation_criteria=revision.new_generation_criteria,
            id_manager=revision.id_manager,
            manager_name=revision.manager.user.name,
        )


class PlanRead(BaseModel):
    """Plan con sus parámetros de generación (RF11)."""

    id_plan: int
    creation_date: datetime
    status: PlanStatus
    criticality_level: Criticality
    preventive_percentage: int
    corrective_percentage: int
    predictive_percentage: int
    system_coverage: int
    total_task_count: int
    id_line: int
    line_name: str
    id_creator_technician: int
    creator_name: str
    id_origin_revision: int | None
    is_assigned: bool = Field(
        description="Si el plan ya tiene al menos una asignación a un operario (estado visual «asignado»)"
    )

    @classmethod
    def from_plan(cls, plan: Plan) -> Self:
        """Construye la respuesta a partir del modelo (con línea, creador y asignaciones cargados)."""
        return cls(
            id_plan=plan.id_plan,
            creation_date=plan.creation_date,
            status=plan.status,
            criticality_level=plan.criticality_level,
            preventive_percentage=plan.preventive_percentage,
            corrective_percentage=plan.corrective_percentage,
            predictive_percentage=plan.predictive_percentage,
            system_coverage=plan.system_coverage,
            total_task_count=plan.total_task_count,
            id_line=plan.id_line,
            line_name=plan.line.name,
            id_creator_technician=plan.id_creator_technician,
            creator_name=plan.creator_technician.user.name,
            id_origin_revision=plan.id_origin_revision,
            is_assigned=bool(plan.assignments),
        )


class PlanDetail(PlanRead):
    """Plan con sus tareas, su distribución real, sus validaciones y su revisión."""

    tasks: list[TaskRead]
    actual_type_counts: dict[TaskType, int]
    actual_equipment_count: int
    validations: list[ValidationRead]
    revisions: list[RevisionRead]

    @classmethod
    def from_plan_detail(cls, plan: Plan) -> Self:
        """Construye el detalle; ``plan`` debe traer cargadas tareas, validaciones y revisiones."""
        base = PlanRead.from_plan(plan)
        tasks = sorted((m.task for m in plan.tasks), key=lambda task: task.id_task)
        counts = {task_type: 0 for task_type in TaskType}
        for task in tasks:
            counts[task.type] += 1
        return cls(
            **base.model_dump(),
            tasks=[TaskRead.from_task(task) for task in tasks],
            actual_type_counts=counts,
            actual_equipment_count=len({task.id_equipment for task in tasks}),
            validations=[
                ValidationRead.from_validation(v)
                for v in sorted(plan.validations, key=lambda v: v.id_validation)
            ],
            revisions=[
                RevisionRead.from_revision(r)
                for r in sorted(plan.revisions, key=lambda r: r.id_revision)
            ],
        )
