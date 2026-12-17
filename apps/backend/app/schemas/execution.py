"""Esquemas de asignación, intervenciones y reinspecciones (RF17 a RF24)."""

from datetime import date, datetime
from typing import Annotated, Self

from pydantic import BaseModel, StringConstraints, field_validator

from app.core.text import clean_text
from app.db.enums import InterventionResult, ManualResult, ReinspectionStatus
from app.models.execution import Intervention, Reinspection
from app.models.plans import PlanOperatorAssignment
from app.schemas.infrastructure import LineRead
from app.schemas.plans import PlanRead


def _clean_optional(value: str | None) -> str | None:
    """Limpia un texto opcional; si queda vacío se guarda como ausente."""
    return (clean_text(value) or None) if value is not None else None


def _clean_required(value: str) -> str:
    """Limpia un texto obligatorio y exige que no quede vacío."""
    cleaned = clean_text(value)
    if not cleaned:
        raise ValueError("No puede estar vacío")
    return cleaned


Observations = Annotated[str, StringConstraints(max_length=1000)]


# --- Asignación de planes a operarios (RF17, RF18) --------------------------------------------


class AssignmentCreate(BaseModel):
    """Asigna un plan a un operario en una fecha."""

    id_operator: int
    assignment_date: date


class AssignmentRead(BaseModel):
    """Plan asignado a un operario en una fecha."""

    id_operator: int
    operator_name: str
    assignment_date: date
    id_plan: int

    @classmethod
    def from_assignment(cls, assignment: PlanOperatorAssignment) -> Self:
        """Construye la respuesta a partir del modelo (con operario y usuario cargados)."""
        return cls(
            id_operator=assignment.id_operator,
            operator_name=assignment.operator.user.name,
            assignment_date=assignment.assignment_date,
            id_plan=assignment.id_plan,
        )


class OperatorPlanItem(BaseModel):
    """Un plan asignado a un operario, con su fecha."""

    assignment_date: date
    plan: PlanRead


class OperatorLinePlans(BaseModel):
    """Planes de un operario en una línea de producción (RF18)."""

    line: LineRead
    plans: list[OperatorPlanItem]


# --- Intervenciones (RF19, RF20) --------------------------------------------------------------


class InterventionCreate(BaseModel):
    """Registro de una intervención. La fecha y hora las pone el servidor (RF19)."""

    id_task: int
    result: InterventionResult
    observations: Observations | None = None

    _clean = field_validator("observations")(_clean_optional)


class InterventionRead(BaseModel):
    """Intervención registrada por un operario."""

    id_intervention: int
    occurred_at: datetime
    result: InterventionResult
    observations: str | None
    id_plan: int
    id_task: int
    task_description: str
    id_operator: int
    operator_name: str

    @classmethod
    def from_intervention(cls, intervention: Intervention) -> Self:
        """Construye la respuesta a partir del modelo (con tarea y operario cargados)."""
        return cls(
            id_intervention=intervention.id_intervention,
            occurred_at=intervention.occurred_at,
            result=intervention.result,
            observations=intervention.observations,
            id_plan=intervention.id_plan,
            id_task=intervention.id_task,
            task_description=intervention.task.description,
            id_operator=intervention.id_operator,
            operator_name=intervention.operator.user.name,
        )


# --- Reinspecciones (RF21 a RF24) -------------------------------------------------------------


class ReinspectionCreate(BaseModel):
    """Solicitud de reinspección de una intervención propia (RF21, RF22)."""

    reason: Annotated[str, StringConstraints(max_length=1000)]
    id_additional_technician: int | None = None

    _clean = field_validator("reason")(_clean_required)


class ReinspectionResolve(BaseModel):
    """Resolución de una reinspección por un técnico (RF23)."""

    manual_result: ManualResult


class ReinspectionRead(BaseModel):
    """Solicitud de reinspección con su estado y su resultado (RF24)."""

    id_reinspection: int
    request_date: datetime
    reason: str
    status: ReinspectionStatus
    manual_result: ManualResult | None
    resolution_date: datetime | None
    id_intervention: int
    id_plan: int
    id_task: int
    task_description: str
    id_operator: int
    operator_name: str
    id_additional_technician: int | None
    additional_technician_name: str | None
    id_resolver_technician: int | None
    resolver_technician_name: str | None

    @classmethod
    def from_reinspection(cls, reinspection: Reinspection) -> Self:
        """Construye la respuesta a partir del modelo (con todas sus relaciones cargadas)."""
        intervention = reinspection.intervention
        additional = reinspection.additional_technician
        resolver = reinspection.resolver_technician
        return cls(
            id_reinspection=reinspection.id_reinspection,
            request_date=reinspection.request_date,
            reason=reinspection.reason,
            status=reinspection.status,
            manual_result=reinspection.manual_result,
            resolution_date=reinspection.resolution_date,
            id_intervention=intervention.id_intervention,
            id_plan=intervention.id_plan,
            id_task=intervention.id_task,
            task_description=intervention.task.description,
            id_operator=intervention.id_operator,
            operator_name=intervention.operator.user.name,
            id_additional_technician=reinspection.id_additional_technician,
            additional_technician_name=additional.user.name if additional else None,
            id_resolver_technician=reinspection.id_resolver_technician,
            resolver_technician_name=resolver.user.name if resolver else None,
        )
