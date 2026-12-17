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

from collections.abc import Sequence
from datetime import UTC, datetime
from typing import TYPE_CHECKING, Any

from app.db.enums import SensorType
from app.schemas.sensors import Granularity
from app.services.sensor_validation import RejectedReading, ValidReading

if TYPE_CHECKING:
    from pymongo.database import Database

READINGS = "sensor_readings"
REJECTED = "sensor_readings_rejected"
MAX_STATS_ROWS = 5000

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


def _aware(moment: datetime) -> datetime:
    """MongoDB devuelve fechas sin zona; siempre son UTC."""
    return moment if moment.tzinfo else moment.replace(tzinfo=UTC)


def _existing_keys(
    mongo: "Database[dict[str, Any]]", id_equipment: int, readings: Sequence[ValidReading]
) -> set[tuple[str, datetime]]:
    """Claves ``(sensor, instante)`` de las lecturas del lote que ya están guardadas."""
    cursor = mongo[READINGS].find(
        {
            "meta.id_equipment": id_equipment,
            "meta.sensor_type": {"$in": sorted({r.sensor_type.value for r in readings})},
            "measured_at": {"$in": sorted({r.measured_at for r in readings})},
        },
        {"_id": 0, "meta.sensor_type": 1, "measured_at": 1},
    )
    return {(doc["meta"]["sensor_type"], _aware(doc["measured_at"])) for doc in cursor}


def insert_readings(
    mongo: "Database[dict[str, Any]]", id_equipment: int, readings: Sequence[ValidReading]
) -> tuple[int, int]:
    """Inserta las lecturas nuevas en lote; las repetidas se descartan (solo adición).

    Una lectura es repetida si ya está en la colección o aparece antes en el mismo lote con el
    mismo sensor e instante.

    Returns:
        Tupla ``(insertadas, duplicadas)``.
    """
    if not readings:
        return 0, 0
    taken = _existing_keys(mongo, id_equipment, readings)
    documents = []
    for reading in readings:
        key = (reading.sensor_type.value, reading.measured_at)
        if key in taken:
            continue
        taken.add(key)
        documents.append(
            {
                "measured_at": reading.measured_at,
                "meta": {"id_equipment": id_equipment, "sensor_type": reading.sensor_type.value},
                "value": reading.value,
            }
        )
    if documents:
        mongo[READINGS].insert_many(documents, ordered=False)
    return len(documents), len(readings) - len(documents)


def insert_rejected(
    mongo: "Database[dict[str, Any]]",
    id_equipment: int,
    rejected: Sequence[RejectedReading],
    received_at: datetime,
) -> None:
    """Guarda las lecturas incorrectas para su revisión."""
    if not rejected:
        return
    mongo[REJECTED].insert_many(
        [
            {
                "id_equipment": id_equipment,
                "received_at": received_at,
                "reason": item.reason,
                "raw": item.raw,
            }
            for item in rejected
        ]
    )


def _match(
    id_equipments: Sequence[int],
    sensor_type: SensorType | None,
    date_from: datetime | None,
    date_to: datetime | None,
) -> dict[str, Any]:
    """Construye el filtro por equipo(s), sensor y período (ambos extremos incluidos)."""
    match: dict[str, Any] = {"meta.id_equipment": {"$in": list(id_equipments)}}
    if sensor_type is not None:
        match["meta.sensor_type"] = sensor_type.value
    moment: dict[str, datetime] = {}
    if date_from is not None:
        moment["$gte"] = date_from
    if date_to is not None:
        moment["$lte"] = date_to
    if moment:
        match["measured_at"] = moment
    return match


def build_stats_pipeline(
    id_equipments: Sequence[int],
    *,
    sensor_type: SensorType | None,
    date_from: datetime | None,
    date_to: datetime | None,
    granularity: Granularity,
) -> list[dict[str, Any]]:
    """Construye el pipeline de agregación: cantidad, mínimo, máximo y promedio.

    Agrupa por equipo y sensor y, si se pide, por hora o por día.
    """
    group_key: dict[str, Any] = {
        "id_equipment": "$meta.id_equipment",
        "sensor_type": "$meta.sensor_type",
    }
    sort: dict[str, int] = {"_id.id_equipment": 1, "_id.sensor_type": 1}
    if granularity is not Granularity.none:
        group_key["period"] = {
            "$dateTrunc": {"date": "$measured_at", "unit": granularity.value, "timezone": "UTC"}
        }
        sort["_id.period"] = 1
    return [
        {"$match": _match(id_equipments, sensor_type, date_from, date_to)},
        {
            "$group": {
                "_id": group_key,
                "count": {"$sum": 1},
                "min": {"$min": "$value"},
                "max": {"$max": "$value"},
                "avg": {"$avg": "$value"},
            }
        },
        {"$sort": sort},
        {"$limit": MAX_STATS_ROWS},
    ]


def aggregate_stats(
    mongo: "Database[dict[str, Any]]",
    id_equipments: Sequence[int],
    *,
    sensor_type: SensorType | None,
    date_from: datetime | None,
    date_to: datetime | None,
    granularity: Granularity,
) -> list[dict[str, Any]]:
    """Ejecuta las estadísticas y devuelve filas planas listas para el esquema."""
    if not id_equipments:
        return []
    pipeline = build_stats_pipeline(
        id_equipments,
        sensor_type=sensor_type,
        date_from=date_from,
        date_to=date_to,
        granularity=granularity,
    )
    rows = []
    for document in mongo[READINGS].aggregate(pipeline):
        key = document["_id"]
        period = key.get("period")
        rows.append(
            {
                "id_equipment": key["id_equipment"],
                "sensor_type": key["sensor_type"],
                "period_start": _aware(period) if period is not None else None,
                "count": document["count"],
                "min": document["min"],
                "max": document["max"],
                "avg": document["avg"],
            }
        )
    return rows


def list_readings(
    mongo: "Database[dict[str, Any]]",
    id_equipment: int,
    *,
    sensor_type: SensorType | None,
    date_from: datetime | None,
    date_to: datetime | None,
    limit: int,
    offset: int,
) -> tuple[list[dict[str, Any]], int]:
    """Lista lecturas de un equipo, de la más reciente a la más antigua, con su total."""
    match = _match([id_equipment], sensor_type, date_from, date_to)
    collection = mongo[READINGS]
    total = collection.count_documents(match)
    cursor = (
        collection.find(match, {"_id": 0})
        .sort([("measured_at", -1), ("meta.sensor_type", 1)])
        .skip(offset)
        .limit(limit)
    )
    items = [
        {
            "id_equipment": document["meta"]["id_equipment"],
            "sensor_type": document["meta"]["sensor_type"],
            "measured_at": _aware(document["measured_at"]),
            "value": document["value"],
        }
        for document in cursor
    ]
    return items, total


def list_rejected(
    mongo: "Database[dict[str, Any]]", id_equipment: int, *, limit: int, offset: int
) -> tuple[list[dict[str, Any]], int]:
    """Lista las lecturas rechazadas de un equipo, las más recientes primero."""
    collection = mongo[REJECTED]
    total = collection.count_documents({"id_equipment": id_equipment})
    cursor = (
        collection.find({"id_equipment": id_equipment}, {"_id": 0})
        .sort([("received_at", -1)])
        .skip(offset)
        .limit(limit)
    )
    items = []
    for document in cursor:
        document["received_at"] = _aware(document["received_at"])
        items.append(document)
    return items, total
