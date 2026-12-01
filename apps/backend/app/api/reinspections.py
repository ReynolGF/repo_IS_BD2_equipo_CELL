"""Solicitudes de reinspección de intervenciones (RF21 a RF24)."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_operator
from app.core.database import get_db
from app.models.users import Operator
from app.schemas.execution import ReinspectionCreate, ReinspectionRead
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
