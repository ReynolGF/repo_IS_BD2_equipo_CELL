"""Planes de mantenimiento: generación, consulta, validación y revisión (RF9 a RF16)."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_manager, get_current_technician, require_role
from app.core.database import get_db
from app.db.enums import Occupation, PlanStatus
from app.models.users import PlantManager, Technician, User
from app.schemas.common import Page
from app.schemas.plans import (
    PlanDetail,
    PlanGenerate,
    PlanRead,
    RevisionCreate,
    ValidationCreate,
)
from app.services import plan_generation
from app.services import plans as service

router = APIRouter(prefix="/plans", tags=["plans"])

_can_read_plans = require_role(
    Occupation.technician, Occupation.plant_manager, Occupation.administrator
)


# El operario también ve el detalle, pero solo de los planes que tiene asignados.
_can_read_plan_detail = require_role(
    Occupation.technician,
    Occupation.plant_manager,
    Occupation.administrator,
    Occupation.operator,
)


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


@router.get("", response_model=Page[PlanRead])
def list_plans(
    id_line: int | None = Query(default=None),
    plan_status: PlanStatus | None = Query(default=None, alias="status"),
    id_creator_technician: int | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(_can_read_plans),
    db: Session = Depends(get_db),
) -> Page[PlanRead]:
    """Lista planes. Un técnico ve los de sus líneas; el jefe y el administrador, todos."""
    plans, total = service.list_plans(
        db,
        user,
        id_line=id_line,
        status=plan_status,
        id_creator=id_creator_technician,
        limit=limit,
        offset=offset,
    )
    return Page[PlanRead](
        items=[PlanRead.from_plan(plan) for plan in plans],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/{id_plan}", response_model=PlanDetail)
def get_plan(
    id_plan: int,
    user: User = Depends(_can_read_plan_detail),
    db: Session = Depends(get_db),
) -> PlanDetail:
    """Devuelve un plan con sus tareas, validaciones y revisión.

    Un operario solo accede a los planes que tiene asignados.
    """
    return PlanDetail.from_plan_detail(service.get_plan(db, user, id_plan))


@router.post("/{id_plan}/validate", response_model=PlanDetail)
def validate_plan(
    id_plan: int,
    body: ValidationCreate,
    technician: Technician = Depends(get_current_technician),
    db: Session = Depends(get_db),
) -> PlanDetail:
    """Valida un plan generado (técnico con permiso de validación en la línea)."""
    return PlanDetail.from_plan_detail(service.validate_plan(db, technician, id_plan, body))


@router.post("/{id_plan}/review", response_model=PlanDetail)
def review_plan(
    id_plan: int,
    body: RevisionCreate,
    manager: PlantManager = Depends(get_current_manager),
    db: Session = Depends(get_db),
) -> PlanDetail:
    """Revisa un plan validado: lo aprueba o pide uno nuevo con criterios (jefe de planta).

    Pedir un plan nuevo rechaza el plan: se desasigna a sus operarios y queda como registro.
    """
    return PlanDetail.from_plan_detail(service.review_plan(db, manager, id_plan, body))
