from datetime import UTC, datetime

from app.db.enums import SensorType
from app.repositories.sensors import READINGS, insert_readings
from app.services.sensor_validation import ValidReading
from tests.fakes import FakeMongoDatabase

T1 = datetime(2026, 11, 1, 10, 0, tzinfo=UTC)
T2 = datetime(2026, 11, 1, 10, 1, tzinfo=UTC)


def _reading(sensor: SensorType, moment: datetime, value: float) -> ValidReading:
    return ValidReading(sensor_type=sensor, measured_at=moment, value=value)


def test_guarda_con_la_forma_de_serie_temporal() -> None:
    mongo = FakeMongoDatabase()
    assert insert_readings(mongo, 9, [_reading(SensorType.pressure, T1, 4.5)]) == (1, 0)  # type: ignore[arg-type]
    assert mongo[READINGS].documents == [
        {"measured_at": T1, "meta": {"id_equipment": 9, "sensor_type": "pressure"}, "value": 4.5}
    ]


def test_descarta_repetidas_dentro_del_lote_y_ya_guardadas() -> None:
    mongo = FakeMongoDatabase()
    batch = [
        _reading(SensorType.temperature, T1, 1),
        _reading(SensorType.temperature, T1, 2),  # repetida en el lote
        _reading(SensorType.vibration, T1, 3),  # otro sensor, mismo instante: no es repetida
        _reading(SensorType.temperature, T2, 4),
    ]
    assert insert_readings(mongo, 1, batch) == (3, 1)  # type: ignore[arg-type]
    assert insert_readings(mongo, 1, batch) == (0, 4)  # type: ignore[arg-type]
    # Conserva el primer valor: no se sobrescribe
    assert [d["value"] for d in mongo[READINGS].documents] == [1, 3, 4]


def test_otro_equipo_no_cuenta_como_repetida() -> None:
    mongo = FakeMongoDatabase()
    reading = _reading(SensorType.temperature, T1, 1)
    assert insert_readings(mongo, 1, [reading]) == (1, 0)  # type: ignore[arg-type]
    assert insert_readings(mongo, 2, [reading]) == (1, 0)  # type: ignore[arg-type]


def test_lote_vacio_o_todo_repetido_no_escribe() -> None:
    mongo = FakeMongoDatabase()
    assert insert_readings(mongo, 1, []) == (0, 0)  # type: ignore[arg-type]
    reading = _reading(SensorType.temperature, T1, 1)
    insert_readings(mongo, 1, [reading])  # type: ignore[arg-type]
    calls = mongo[READINGS].insert_calls
    insert_readings(mongo, 1, [reading])  # type: ignore[arg-type]
    assert mongo[READINGS].insert_calls == calls
