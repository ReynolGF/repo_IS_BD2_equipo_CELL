"""Planes de mantenimiento: generación, consulta, validación y revisión (RF9 a RF16)."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_technician
from app.core.database import get_db
from app.models.users import Technician
from app.schemas.plans import PlanDetail, PlanGenerate
from app.services import plan_generation

router = APIRouter(prefix="/plans", tags=["plans"])


@router.post("/generate", response_model=PlanDetail, status_code=status.HTTP_201_CREATED)
def generate_plan(
    body: PlanGenerate,
    technician: Technician = Depends(get_current_technician),
    db: Session = Depends(get_db),
) -> PlanDetail:
    """Genera un plan automáticamente para una línea donde el técnico puede generar planes.

    Con ``id_origin_revision`` el plan nuevo queda asociado a la revisión del jefe de planta que
    lo pidió.
    """
    return PlanDetail.from_plan_detail(plan_generation.generate_plan(db, technician, body))
