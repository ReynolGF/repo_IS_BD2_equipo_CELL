"""Caché Redis del estado operativo de los equipos (RF42).

Patrón *cache-aside* con escritura al cambiar. Esta clase no depende de SQLAlchemy, así que
se puede probar con un Redis falso. Si Redis falla, cada método registra una advertencia y
continúa: la caché nunca puede impedir consultar ni cambiar un estado.
"""

import json
import logging
from collections.abc import Sequence
from datetime import datetime
from typing import TYPE_CHECKING, Any, Protocol

from app.db.enums import OperationalStatus
from app.schemas.status import EquipmentStatusRead

if TYPE_CHECKING:
    from app.models.infrastructure import EquipmentSystem

logger = logging.getLogger(__name__)

KEY_PREFIX = "equipment:status:"
DEFAULT_TTL_SECONDS = 300


class RedisLike(Protocol):
    """Las pocas operaciones de Redis que usa la caché (permite sustituirlo en las pruebas)."""

    def get(self, name: str) -> Any:
        """Devuelve el valor de una clave o ``None``."""
        ...

    def mget(self, keys: Sequence[str]) -> Any:
        """Devuelve los valores de varias claves (``None`` donde faltan)."""
        ...

    def set(self, name: str, value: str, ex: int | None = None) -> Any:
        """Guarda un valor con caducidad opcional en segundos."""
        ...

    def delete(self, *names: str) -> Any:
        """Borra claves."""
        ...


def _key(id_equipment: int) -> str:
    return f"{KEY_PREFIX}{id_equipment}"


def _decode(raw: Any) -> EquipmentStatusRead | None:
    """Reconstruye la entrada guardada; un valor dañado se trata como ausente."""
    if raw is None:
        return None
    try:
        data = json.loads(raw)
        return EquipmentStatusRead(
            id_equipment=int(data["id_equipment"]),
            operational_status=OperationalStatus(data["operational_status"]),
            status_date=datetime.fromisoformat(data["status_date"]),
            source="cache",
        )
    except (ValueError, KeyError, TypeError):
        return None


class EquipmentStatusCache:
    """Caché del estado operativo con clave ``id_equipo``; todos sus métodos toleran fallos."""

    def __init__(self, client: RedisLike, ttl_seconds: int = DEFAULT_TTL_SECONDS) -> None:
        """Crea la caché sobre un cliente Redis con la caducidad indicada."""
        self._client = client
        self._ttl = ttl_seconds

    def get(self, id_equipment: int) -> EquipmentStatusRead | None:
        """Devuelve la entrada guardada, o ``None`` si falta, expiró o Redis falla."""
        try:
            return _decode(self._client.get(_key(id_equipment)))
        except Exception:  # noqa: BLE001 - cualquier fallo de Redis equivale a "no está"
            logger.warning("Redis no disponible al leer el estado de %s", id_equipment)
            return None

    def get_many(self, ids: Sequence[int]) -> dict[int, EquipmentStatusRead]:
        """Devuelve las entradas presentes entre ``ids`` (con una sola consulta a Redis)."""
        if not ids:
            return {}
        try:
            values = self._client.mget([_key(i) for i in ids])
        except Exception:  # noqa: BLE001
            logger.warning("Redis no disponible al leer estados de una línea")
            return {}
        found: dict[int, EquipmentStatusRead] = {}
        for id_equipment, raw in zip(ids, values, strict=True):
            entry = _decode(raw)
            if entry is not None:
                found[id_equipment] = entry
        return found

    def store(self, equipment: "EquipmentSystem") -> None:
        """Guarda (o actualiza) el estado vigente de un equipo. Falla en silencio."""
        payload = json.dumps(
            {
                "id_equipment": equipment.id_equipment,
                "operational_status": equipment.operational_status.value,
                "status_date": equipment.status_date.isoformat(),
            }
        )
        try:
            self._client.set(_key(equipment.id_equipment), payload, ex=self._ttl)
        except Exception:  # noqa: BLE001
            logger.warning("Redis no disponible al guardar el estado de %s", equipment.id_equipment)

    def invalidate(self, id_equipment: int) -> None:
        """Borra la entrada de un equipo. Falla en silencio."""
        try:
            self._client.delete(_key(id_equipment))
        except Exception:  # noqa: BLE001
            logger.warning("Redis no disponible al borrar el estado de %s", id_equipment)
