"""Esquemas de asignación, intervenciones y reinspecciones (RF17 a RF24)."""

from datetime import date, datetime
from typing import Annotated, Self

from pydantic import BaseModel, StringConstraints, field_validator

from app.core.text import clean_text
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
