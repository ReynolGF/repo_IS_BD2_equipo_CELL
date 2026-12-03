"""Convierte la colección ``sensor_readings`` normal (Fase 6 inicial) en una serie temporal.

Uso::

    python -m app.scripts.migrate_sensor_readings

Renombra la colección vieja a ``sensor_readings_old``, crea la serie temporal y copia todas las
lecturas con la nueva forma ``{measured_at, meta: {id_equipment, sensor_type}, value}``. No borra
la colección vieja: se elimina a mano cuando se compruebe el resultado. Si ``sensor_readings`` ya
es una serie temporal o no existe, no hace nada.
"""

import logging
from typing import Any

from pymongo.database import Database

from app.core.database import mongo_db
from app.repositories import sensors as repo

logger = logging.getLogger(__name__)

OLD = "sensor_readings_old"
BATCH = 5000


def migrate(mongo: "Database[dict[str, Any]]") -> int:
    """Migra la colección y devuelve cuántas lecturas copió (0 si no había nada que migrar)."""
    existing = list(mongo.list_collections(filter={"name": repo.READINGS}))
    if not existing or existing[0].get("type") == "timeseries":
        return 0
    mongo[repo.READINGS].rename(OLD)
    repo.ensure_collections(mongo)
    copied = 0
    batch: list[dict[str, Any]] = []
    for document in mongo[OLD].find({}, {"_id": 0}):
        batch.append(
            {
                "measured_at": document["measured_at"],
                "meta": {
                    "id_equipment": document["id_equipment"],
                    "sensor_type": document["sensor_type"],
                },
                "value": document["value"],
            }
        )
        if len(batch) >= BATCH:
            mongo[repo.READINGS].insert_many(batch, ordered=False)
            copied += len(batch)
            batch = []
    if batch:
        mongo[repo.READINGS].insert_many(batch, ordered=False)
        copied += len(batch)
    return copied


def main() -> None:
    """Punto de entrada del script."""
    logging.basicConfig(level=logging.INFO)
    copied = migrate(mongo_db)
    logger.info("Lecturas copiadas: %s (la colección %s se conserva)", copied, OLD)


if __name__ == "__main__":
    main()
