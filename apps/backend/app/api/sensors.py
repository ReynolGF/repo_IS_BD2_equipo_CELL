"""Lecturas de sensores y análisis agregado (RF38 a RF40)."""

from datetime import datetime
from typing import Any

from fastapi import APIRouter, Depends, Query, status
from pymongo.database import Database
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.core.database import get_db, get_mongo_db
from app.db.enums import Occupation, SensorType
from app.models.users import User
from app.schemas.common import Page
from app.schemas.sensors import (
    Granularity,
    IngestResult,
    ReadingBatch,
    ReadingRead,
    RejectedReadingRead,
    SensorStats,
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


@router.get("/equipment/{id_equipment}/readings", response_model=Page[ReadingRead])
def list_readings(
    id_equipment: int,
    sensor_type: SensorType | None = _SensorType,
    date_from: datetime | None = _DateFrom,
    date_to: datetime | None = _DateTo,
    limit: int = Query(default=100, ge=1, le=1000),
    offset: int = Query(default=0, ge=0),
    _user: User = Depends(_can_analyze),
    db: Session = Depends(get_db),
    mongo: Database[dict[str, Any]] = Depends(get_mongo_db),
) -> Page[ReadingRead]:
    """Lista las lecturas del equipo, de la más reciente a la más antigua."""
    items, total = service.list_readings(
        db,
        mongo,
        id_equipment,
        sensor_type=sensor_type,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
        offset=offset,
    )
    return Page[ReadingRead](items=items, total=total, limit=limit, offset=offset)


@router.get("/equipment/{id_equipment}/readings/rejected", response_model=Page[RejectedReadingRead])
def list_rejected(
    id_equipment: int,
    limit: int = Query(default=100, ge=1, le=1000),
    offset: int = Query(default=0, ge=0),
    _user: User = Depends(_can_ingest),
    db: Session = Depends(get_db),
    mongo: Database[dict[str, Any]] = Depends(get_mongo_db),
) -> Page[RejectedReadingRead]:
    """Lecturas rechazadas del equipo, pendientes de revisión (técnico o administrador)."""
    items, total = service.list_rejected(db, mongo, id_equipment, limit=limit, offset=offset)
    return Page[RejectedReadingRead](items=items, total=total, limit=limit, offset=offset)


@router.get("/equipment/{id_equipment}/readings/stats", response_model=list[SensorStats])
def equipment_stats(
    id_equipment: int,
    sensor_type: SensorType | None = _SensorType,
    date_from: datetime | None = _DateFrom,
    date_to: datetime | None = _DateTo,
    granularity: Granularity = Query(default=Granularity.none),
    _user: User = Depends(_can_analyze),
    db: Session = Depends(get_db),
    mongo: Database[dict[str, Any]] = Depends(get_mongo_db),
) -> list[SensorStats]:
    """Cantidad, mínimo, máximo y promedio por sensor, opcionalmente por hora o por día."""
    return service.equipment_stats(
        db,
        mongo,
        id_equipment,
        sensor_type=sensor_type,
        date_from=date_from,
        date_to=date_to,
        granularity=granularity,
    )


@router.get("/lines/{id_line}/readings/stats", response_model=list[SensorStats])
def line_stats(
    id_line: int,
    sensor_type: SensorType | None = _SensorType,
    date_from: datetime | None = _DateFrom,
    date_to: datetime | None = _DateTo,
    granularity: Granularity = Query(default=Granularity.none),
    _user: User = Depends(_can_analyze),
    db: Session = Depends(get_db),
    mongo: Database[dict[str, Any]] = Depends(get_mongo_db),
) -> list[SensorStats]:
    """Estadísticas de todos los equipos de la línea, por equipo y sensor (RF40)."""
    return service.line_stats(
        db,
        mongo,
        id_line,
        sensor_type=sensor_type,
        date_from=date_from,
        date_to=date_to,
        granularity=granularity,
    )
