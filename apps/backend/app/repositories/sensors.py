"""Acceso a MongoDB: lecturas de sensores (serie temporal) y lecturas rechazadas.

Colección ``sensor_readings``, de tipo **serie temporal** de MongoDB (solo adición; nunca se
borra mientras el equipo esté en uso)::

    {measured_at: <fecha UTC>, meta: {id_equipment, sensor_type}, value: <número>}

``measured_at`` es el campo de tiempo y ``meta`` el de metadatos: MongoDB agrupa las lecturas en
*buckets* por equipo, sensor y tramo de tiempo, lo que comprime el almacenamiento y acelera las
consultas por período. El índice compuesto ``(meta.id_equipment, meta.sensor_type, measured_at)``
sirve a todas las consultas.

Las colecciones de series temporales **no admiten índices únicos**, así que la clave lógica
``(id_equipment, sensor_type, measured_at)`` se hace cumplir aquí, en la aplicación: se descartan
las repetidas del lote y las que ya existen. Dos lotes idénticos enviados a la vez podrían
duplicarse; es una limitación conocida (ver ``docs/sensores-y-cache.md``).

Colección ``sensor_readings_rejected`` (normal): ``{id_equipment, received_at, reason, raw}``.

``pymongo`` solo se importa donde hace falta, para poder probar la construcción de consultas sin
tener el driver instalado.
"""

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from pymongo.database import Database

READINGS = "sensor_readings"
REJECTED = "sensor_readings_rejected"

# Opciones de la colección de series temporales. «minutes» encaja con sensores que miden
# cada pocos segundos o minutos; si midieran mucho más seguido convendría «seconds».
TIMESERIES_OPTIONS: dict[str, str] = {
    "timeField": "measured_at",
    "metaField": "meta",
    "granularity": "minutes",
}


def ensure_collections(mongo: "Database[dict[str, Any]]") -> None:
    """Crea la colección de series temporales y los índices si no existen (idempotente).

    Raises:
        RuntimeError: ``sensor_readings`` ya existe como colección normal (versión anterior);
            hay que migrarla con ``python -m app.scripts.migrate_sensor_readings``.
    """
    from pymongo.errors import CollectionInvalid

    existing = list(mongo.list_collections(filter={"name": READINGS}))
    if not existing:
        try:
            mongo.create_collection(READINGS, timeseries=TIMESERIES_OPTIONS)
        except CollectionInvalid:
            pass  # otro proceso la creó justo antes
    elif existing[0].get("type") != "timeseries":
        raise RuntimeError(
            "sensor_readings existe como colección normal; migrarla con "
            "'python -m app.scripts.migrate_sensor_readings'"
        )
    mongo[READINGS].create_index(
        [("meta.id_equipment", 1), ("meta.sensor_type", 1), ("measured_at", 1)],
        name="ix_reading_equipment_sensor_moment",
    )
    mongo[REJECTED].create_index(
        [("id_equipment", 1), ("received_at", -1)], name="ix_rejected_equipment_received"
    )
