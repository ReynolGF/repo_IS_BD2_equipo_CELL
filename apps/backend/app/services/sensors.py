"""Lecturas de sensores en MongoDB y su análisis agregado (RF38 a RF40).

PostgreSQL sigue siendo la fuente de verdad de los equipos y las líneas: antes de guardar o
consultar se comprueba que el equipo exista y, para una línea, sus equipos se obtienen de la base
relacional. MongoDB no impone claves foráneas, así que esa referencia es lógica.
"""

from datetime import UTC, datetime
from typing import Any

from pymongo.database import Database
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.repositories import infrastructure as infra_repo
from app.repositories import sensors as repo
from app.schemas.sensors import (
    IngestResult,
    ReadingBatch,
)
from app.services.sensor_validation import RejectedReading, ValidReading, validate_reading

type Mongo = Database[dict[str, Any]]


def _require_equipment(db: Session, id_equipment: int) -> None:
    """Comprueba que el equipo exista en la base relacional."""
    if infra_repo.get_equipment(db, id_equipment) is None:
        raise NotFoundError("Equipo no encontrado")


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
