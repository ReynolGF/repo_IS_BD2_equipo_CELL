from datetime import UTC, datetime

from app.db.enums import SensorType
from app.repositories.sensors import MAX_STATS_ROWS, build_stats_pipeline
from app.schemas.sensors import Granularity

START = datetime(2026, 11, 1, tzinfo=UTC)
END = datetime(2026, 11, 8, tzinfo=UTC)


def test_pipeline_sin_agrupar_por_periodo() -> None:
    pipeline = build_stats_pipeline(
        [3, 1],
        sensor_type=None,
        date_from=None,
        date_to=None,
        granularity=Granularity.none,
    )
    match, group, sort, limit = pipeline
    assert match == {"$match": {"meta.id_equipment": {"$in": [3, 1]}}}
    assert group["$group"]["_id"] == {
        "id_equipment": "$meta.id_equipment",
        "sensor_type": "$meta.sensor_type",
    }
    assert set(group["$group"]) == {"_id", "count", "min", "max", "avg"}
    assert sort == {"$sort": {"_id.id_equipment": 1, "_id.sensor_type": 1}}
    assert limit == {"$limit": MAX_STATS_ROWS}


def test_pipeline_filtra_por_sensor_y_periodo_con_extremos_incluidos() -> None:
    pipeline = build_stats_pipeline(
        [7],
        sensor_type=SensorType.vibration,
        date_from=START,
        date_to=END,
        granularity=Granularity.none,
    )
    assert pipeline[0]["$match"] == {
        "meta.id_equipment": {"$in": [7]},
        "meta.sensor_type": "vibration",
        "measured_at": {"$gte": START, "$lte": END},
    }


def test_pipeline_con_un_solo_extremo() -> None:
    only_from = build_stats_pipeline(
        [1], sensor_type=None, date_from=START, date_to=None, granularity=Granularity.none
    )
    assert only_from[0]["$match"]["measured_at"] == {"$gte": START}
    only_to = build_stats_pipeline(
        [1], sensor_type=None, date_from=None, date_to=END, granularity=Granularity.none
    )
    assert only_to[0]["$match"]["measured_at"] == {"$lte": END}


def test_pipeline_agrupa_por_hora_o_por_dia_en_utc() -> None:
    for granularity in (Granularity.hour, Granularity.day):
        pipeline = build_stats_pipeline(
            [1], sensor_type=None, date_from=None, date_to=None, granularity=granularity
        )
        key = pipeline[1]["$group"]["_id"]
        assert key["period"] == {
            "$dateTrunc": {"date": "$measured_at", "unit": granularity.value, "timezone": "UTC"}
        }
        assert pipeline[2]["$sort"]["_id.period"] == 1
