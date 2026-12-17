"""Lecturas de sensores en MongoDB y su análisis agregado (RF38 a RF40).

PostgreSQL sigue siendo la fuente de verdad de los equipos y las líneas: antes de guardar o
consultar se comprueba que el equipo exista y, para una línea, sus equipos se obtienen de la base
relacional. MongoDB no impone claves foráneas, así que esa referencia es lógica.
"""

from datetime import UTC, datetime
from typing import Any

from pymongo.database import Database
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, NotFoundError
from app.db.enums import SensorType
from app.repositories import infrastructure as infra_repo
from app.repositories import sensors as repo
from app.schemas.sensors import (
    Granularity,
    IngestResult,
    ReadingBatch,
    ReadingRead,
    RejectedReadingRead,
    SensorStats,
)
from app.services.sensor_validation import RejectedReading, ValidReading, validate_reading

type Mongo = Database[dict[str, Any]]


def _require_equipment(db: Session, id_equipment: int) -> None:
    """Comprueba que el equipo exista en la base relacional."""
    if infra_repo.get_equipment(db, id_equipment) is None:
        raise NotFoundError("Equipo no encontrado")


def _check_period(date_from: datetime | None, date_to: datetime | None) -> None:
    """Valida que el período tenga zona horaria y que el inicio no sea posterior al fin."""
    for moment in (date_from, date_to):
        if moment is not None and moment.tzinfo is None:
            raise BusinessRuleError("Las fechas del período deben incluir zona horaria")
    if date_from is not None and date_to is not None and date_from > date_to:
        raise BusinessRuleError("La fecha inicial no puede ser posterior a la final")


def ingest(
    db: Session,
    mongo: Mongo,
    id_equipment: int,
    batch: ReadingBatch,
    *,
    now: datetime | None = None,
) -> IngestResult:
    """Valida y guarda un lote de lecturas de un equipo.

    Las lecturas válidas se guardan (las repetidas se ignoran: el histórico es de solo adición);
    las incorrectas se guardan aparte con su motivo para revisión.

    Raises:
        NotFoundError: El equipo no existe.
    """
    _require_equipment(db, id_equipment)
    now = now or datetime.now(UTC)
    valid: list[ValidReading] = []
    rejected: list[RejectedReading] = []
    for item in batch.readings:
        outcome = validate_reading(item.model_dump(), now=now)
        if isinstance(outcome, ValidReading):
            valid.append(outcome)
        else:
            rejected.append(outcome)
    repo.ensure_collections(mongo)
    inserted, duplicates = repo.insert_readings(mongo, id_equipment, valid)
    repo.insert_rejected(mongo, id_equipment, rejected, now)
    return IngestResult(accepted=inserted, duplicates=duplicates, rejected=len(rejected))


def list_readings(
    db: Session,
    mongo: Mongo,
    id_equipment: int,
    *,
    sensor_type: SensorType | None,
    date_from: datetime | None,
    date_to: datetime | None,
    limit: int,
    offset: int,
) -> tuple[list[ReadingRead], int]:
    """Lista las lecturas de un equipo en un período.

    Raises:
        NotFoundError: El equipo no existe.
        BusinessRuleError: Período inválido.
    """
    _require_equipment(db, id_equipment)
    _check_period(date_from, date_to)
    items, total = repo.list_readings(
        mongo,
        id_equipment,
        sensor_type=sensor_type,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
        offset=offset,
    )
    return [ReadingRead(**item) for item in items], total


def list_rejected(
    db: Session, mongo: Mongo, id_equipment: int, *, limit: int, offset: int
) -> tuple[list[RejectedReadingRead], int]:
    """Lista las lecturas rechazadas de un equipo pendientes de revisión.

    Raises:
        NotFoundError: El equipo no existe.
    """
    _require_equipment(db, id_equipment)
    items, total = repo.list_rejected(mongo, id_equipment, limit=limit, offset=offset)
    return [RejectedReadingRead(**item) for item in items], total


def equipment_stats(
    db: Session,
    mongo: Mongo,
    id_equipment: int,
    *,
    sensor_type: SensorType | None,
    date_from: datetime | None,
    date_to: datetime | None,
    granularity: Granularity,
) -> list[SensorStats]:
    """Estadísticas de un equipo por sensor (y por hora o día si se pide).

    Raises:
        NotFoundError: El equipo no existe.
        BusinessRuleError: Período inválido.
    """
    _require_equipment(db, id_equipment)
    _check_period(date_from, date_to)
    rows = repo.aggregate_stats(
        mongo,
        [id_equipment],
        sensor_type=sensor_type,
        date_from=date_from,
        date_to=date_to,
        granularity=granularity,
    )
    return [SensorStats(**row) for row in rows]


def line_stats(
    db: Session,
    mongo: Mongo,
    id_line: int,
    *,
    sensor_type: SensorType | None,
    date_from: datetime | None,
    date_to: datetime | None,
    granularity: Granularity,
) -> list[SensorStats]:
    """Estadísticas de todos los equipos de una línea, por equipo y sensor.

    Los equipos se obtienen de la base relacional; después se agregan sus lecturas.

    Raises:
        NotFoundError: La línea no existe.
        BusinessRuleError: Período inválido.
    """
    line = infra_repo.get_line(db, id_line)
    if line is None:
        raise NotFoundError("Línea no encontrada")
    _check_period(date_from, date_to)
    id_equipments = sorted(membership.id_equipment for membership in line.equipment)
    rows = repo.aggregate_stats(
        mongo,
        id_equipments,
        sensor_type=sensor_type,
        date_from=date_from,
        date_to=date_to,
        granularity=granularity,
    )
    return [SensorStats(**row) for row in rows]
