"""Esquemas de lecturas de sensores y de su análisis agregado (RF38 a RF40)."""

from datetime import datetime
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, Field, model_validator

from app.db.enums import SensorType


class Granularity(StrEnum):
    """Tamaño del período en que se agrupan las lecturas."""

    none = "none"
    hour = "hour"
    day = "day"


class ReadingIn(BaseModel):
    """Lectura recibida. Los campos se validan uno a uno en el servicio.

    Se aceptan con tipo libre a propósito: una lectura mal formada no debe hacer fallar todo el
    lote; se separa para revisión y se guardan las demás.
    """

    sensor_type: Any = None
    measured_at: Any = None
    value: Any = None

    @model_validator(mode="before")
    @classmethod
    def _parse_moment(cls, data: Any) -> Any:
        """Convierte ``measured_at`` desde texto ISO 8601 cuando es posible."""
        if isinstance(data, dict) and isinstance(data.get("measured_at"), str):
            try:
                data = {**data, "measured_at": datetime.fromisoformat(data["measured_at"])}
            except ValueError:
                pass  # se conserva el texto y el servicio lo rechazará con su motivo
        return data


class ReadingBatch(BaseModel):
    """Lote de lecturas de un equipo (máximo 1000)."""

    readings: list[ReadingIn] = Field(min_length=1, max_length=1000)


class IngestResult(BaseModel):
    """Resultado de procesar un lote."""

    accepted: int
    duplicates: int
    rejected: int


class ReadingRead(BaseModel):
    """Lectura guardada."""

    id_equipment: int
    sensor_type: SensorType
    measured_at: datetime
    value: float


class RejectedReadingRead(BaseModel):
    """Lectura rechazada, pendiente de revisión."""

    id_equipment: int
    received_at: datetime
    reason: str
    raw: str


class SensorStats(BaseModel):
    """Máximo, mínimo, promedio y cantidad de lecturas de un equipo y sensor.

    ``period_start`` solo viene cuando se agrupa por hora o por día.
    """

    id_equipment: int
    sensor_type: SensorType
    period_start: datetime | None = None
    count: int
    min: float
    max: float
    avg: float
