"""Estado operativo de los equipos con caché en Redis (RF41, RF42).

Patrón *cache-aside* con escritura al cambiar:

* Lectura: se busca ``equipment:status:{id}`` en Redis; si falta o expiró, se reconstruye desde
  ``equipment_system`` (PostgreSQL, fuente de verdad) y se guarda con caducidad.
* Escritura: cada cambio de estado se confirma primero en PostgreSQL y después se actualiza la
  caché (ver ``services/lines.py::update_status``).
* Tolerancia a fallos: si Redis no responde, la operación continúa solo con PostgreSQL.
"""

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.infrastructure import EquipmentSystem
from app.repositories import infrastructure as repo
from app.schemas.status import EquipmentStatusRead
from app.services.status_cache import EquipmentStatusCache


def _from_database(equipment: EquipmentSystem) -> EquipmentStatusRead:
    return EquipmentStatusRead(
        id_equipment=equipment.id_equipment,
        operational_status=equipment.operational_status,
        status_date=equipment.status_date,
        source="database",
    )


def get_status(db: Session, cache: EquipmentStatusCache, id_equipment: int) -> EquipmentStatusRead:
    """Devuelve el estado vigente de un equipo, desde la caché si está y si no desde PostgreSQL.

    Raises:
        NotFoundError: El equipo no existe.
    """
    cached = cache.get(id_equipment)
    if cached is not None:
        return cached
    equipment = repo.get_equipment(db, id_equipment)
    if equipment is None:
        raise NotFoundError("Equipo no encontrado")
    cache.store(equipment)
    return _from_database(equipment)


def get_line_statuses(
    db: Session, cache: EquipmentStatusCache, id_line: int
) -> list[EquipmentStatusRead]:
    """Estado vigente de todos los equipos de una línea, ordenados por identificador.

    Pide a Redis todos de una vez y solo consulta PostgreSQL por los que faltan.

    Raises:
        NotFoundError: La línea no existe.
    """
    line = repo.get_line(db, id_line)
    if line is None:
        raise NotFoundError("Línea no encontrada")
    ids = sorted(membership.id_equipment for membership in line.equipment)
    entries = cache.get_many(ids)
    for membership in line.equipment:
        if membership.id_equipment not in entries:
            equipment = membership.equipment
            cache.store(equipment)
            entries[equipment.id_equipment] = _from_database(equipment)
    return [entries[i] for i in ids]
