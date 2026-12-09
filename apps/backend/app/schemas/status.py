"""Esquema del estado operativo servido desde la caché (RF42)."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.db.enums import OperationalStatus


class EquipmentStatusRead(BaseModel):
    """Estado operativo vigente de un equipo (RF41, RF42).

    ``source`` indica de dónde salió la respuesta: ``cache`` (Redis) o ``database`` (PostgreSQL).
    """

    id_equipment: int
    operational_status: OperationalStatus
    status_date: datetime
    source: Literal["cache", "database"]
