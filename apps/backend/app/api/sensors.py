"""Lecturas de sensores y análisis agregado (RF38 a RF40)."""

from typing import Any

from fastapi import APIRouter, Depends, Query, status
from pymongo.database import Database
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.core.database import get_db, get_mongo_db
from app.db.enums import Occupation
from app.models.users import User
from app.schemas.sensors import (
    IngestResult,
    ReadingBatch,
)
from app.services import sensors as service

router = APIRouter(tags=["sensors"])

_can_ingest = require_role(Occupation.technician, Occupation.administrator)
_can_analyze = require_role(
    Occupation.technician, Occupation.plant_manager, Occupation.administrator
)

_SensorType = Query(default=None, description="temperature, vibration o pressure")
_DateFrom = Query(default=None, description="Inicio del período (ISO 8601 con zona horaria)")
_DateTo = Query(default=None, description="Fin del período (ISO 8601 con zona horaria)")


@router.post(
    "/equipment/{id_equipment}/readings",
    response_model=IngestResult,
    status_code=status.HTTP_201_CREATED,
)
def ingest_readings(
    id_equipment: int,
    body: ReadingBatch,
    _user: User = Depends(_can_ingest),
    db: Session = Depends(get_db),
    mongo: Database[dict[str, Any]] = Depends(get_mongo_db),
) -> IngestResult:
    """Guarda un lote de lecturas (máximo 1000) del equipo.

    Unidades: temperatura en °C, vibración en mm/s y presión en kPa. Las lecturas incorrectas no
    fallan el lote: se separan para revisión y se cuentan en ``rejected``. Las repetidas
    (mismo equipo, sensor e instante) se ignoran y se cuentan en ``duplicates``.
    """
    return service.ingest(db, mongo, id_equipment, body)
