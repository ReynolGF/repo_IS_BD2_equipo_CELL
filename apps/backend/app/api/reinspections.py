"""Solicitudes de reinspección de intervenciones (RF21 a RF24)."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_operator, get_current_technician, get_current_user
from app.core.database import get_db
from app.db.enums import ReinspectionStatus
from app.models.users import Operator, Technician, User
from app.schemas.common import Page
from app.schemas.execution import ReinspectionCreate, ReinspectionRead, ReinspectionResolve
from app.services import reinspections as service

router = APIRouter(tags=["reinspections"])


@router.post(
    "/interventions/{id_intervention}/reinspections",
    response_model=ReinspectionRead,
    status_code=status.HTTP_201_CREATED,
)
def request_reinspection(
    id_intervention: int,
    body: ReinspectionCreate,
    operator: Operator = Depends(get_current_operator),
    db: Session = Depends(get_db),
) -> ReinspectionRead:
    """Solicita la reinspección de una intervención propia.

    Lleva el motivo y, opcionalmente, el apoyo de un técnico adicional.
    """
    return ReinspectionRead.from_reinspection(
        service.request_reinspection(db, operator, id_intervention, body)
    )


@router.get("/reinspections", response_model=Page[ReinspectionRead])
def list_reinspections(
    reinspection_status: ReinspectionStatus | None = Query(default=None, alias="status"),
    id_plan: int | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Page[ReinspectionRead]:
    """Lista reinspecciones.

    El operario ve las suyas, el técnico las de sus líneas y el jefe y el administrador todas.
    """
    reinspections, total = service.list_reinspections(
        db, user, status=reinspection_status, id_plan=id_plan, limit=limit, offset=offset
    )
    return Page[ReinspectionRead](
        items=[ReinspectionRead.from_reinspection(r) for r in reinspections],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/reinspections/{id_reinspection}", response_model=ReinspectionRead)
def get_reinspection(
    id_reinspection: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReinspectionRead:
    """Devuelve una reinspección con su estado y su resultado."""
    return ReinspectionRead.from_reinspection(service.get_reinspection(db, user, id_reinspection))


@router.post("/reinspections/{id_reinspection}/resolve", response_model=ReinspectionRead)
def resolve_reinspection(
    id_reinspection: int,
    body: ReinspectionResolve,
    technician: Technician = Depends(get_current_technician),
    db: Session = Depends(get_db),
) -> ReinspectionRead:
    """Resuelve una reinspección pendiente (técnico autorizado en la línea del plan)."""
    return ReinspectionRead.from_reinspection(
        service.resolve_reinspection(db, technician, id_reinspection, body)
    )
