import math
from datetime import UTC, datetime, timedelta, timezone

import pytest

from app.db.enums import SensorType
from app.schemas.sensors import ReadingBatch, ReadingIn
from app.services.sensor_validation import (
    RejectedReading,
    ValidReading,
    validate_reading,
)

NOW = datetime(2026, 11, 15, 12, 0, tzinfo=UTC)


def _item(**over: object) -> dict[str, object]:
    base: dict[str, object] = {
        "sensor_type": "temperature",
        "measured_at": NOW - timedelta(minutes=1),
        "value": 75.5,
    }
    return {**base, **over}


def test_lectura_valida_se_normaliza_a_utc_y_milisegundos() -> None:
    local = timezone(timedelta(hours=-5))
    moment = datetime(2026, 11, 15, 6, 30, 15, 123_987, tzinfo=local)  # 11:30:15.123987 UTC
    result = validate_reading(_item(measured_at=moment, value=80), now=NOW)
    assert isinstance(result, ValidReading)
    assert result.sensor_type is SensorType.temperature
    assert result.measured_at == datetime(2026, 11, 15, 11, 30, 15, 123_000, tzinfo=UTC)
    assert result.measured_at.utcoffset() == timedelta(0)
    assert result.value == 80.0
    assert isinstance(result.value, float)


@pytest.mark.parametrize("sensor_type", ["temperature", "vibration", "pressure"])
def test_acepta_los_tres_tipos(sensor_type: str) -> None:
    assert isinstance(
        validate_reading(_item(sensor_type=sensor_type, value=10), now=NOW), ValidReading
    )


@pytest.mark.parametrize("sensor_type", ["humidity", "", None, 3, ["temperature"], "Temperature"])
def test_rechaza_tipo_de_sensor_desconocido(sensor_type: object) -> None:
    result = validate_reading(_item(sensor_type=sensor_type), now=NOW)
    assert isinstance(result, RejectedReading)
    assert "sensor" in result.reason.lower()


@pytest.mark.parametrize("moment", [None, "ayer", 1731672000, 12.5])
def test_rechaza_fecha_ausente_o_invalida(moment: object) -> None:
    result = validate_reading(_item(measured_at=moment), now=NOW)
    assert isinstance(result, RejectedReading)


def test_rechaza_fecha_sin_zona_horaria_y_futura() -> None:
    naive = validate_reading(_item(measured_at=datetime(2026, 11, 15, 11, 0)), now=NOW)
    assert isinstance(naive, RejectedReading)
    assert "zona horaria" in naive.reason
    future = validate_reading(_item(measured_at=NOW + timedelta(hours=1)), now=NOW)
    assert isinstance(future, RejectedReading)
    assert "futuro" in future.reason
    # Dentro de la tolerancia de reloj se acepta
    near = validate_reading(_item(measured_at=NOW + timedelta(minutes=4)), now=NOW)
    assert isinstance(near, ValidReading)


@pytest.mark.parametrize(
    "value", [None, "75", True, False, [1], math.nan, math.inf, -math.inf, {"v": 1}]
)
def test_rechaza_valores_que_no_son_numeros_finitos(value: object) -> None:
    assert isinstance(validate_reading(_item(value=value), now=NOW), RejectedReading)


@pytest.mark.parametrize(
    ("sensor_type", "value", "ok"),
    [
        ("temperature", -100, True),
        ("temperature", -100.1, False),
        ("temperature", 2000, True),
        ("temperature", 2000.1, False),
        ("vibration", 0, True),
        ("vibration", -0.1, False),
        ("vibration", 500, True),
        ("vibration", 500.1, False),
        ("pressure", 0, True),
        ("pressure", -1, False),
        ("pressure", 100_000, True),
        ("pressure", 100_001, False),
    ],
)
def test_rangos_plausibles_por_sensor(sensor_type: str, value: float, ok: bool) -> None:
    result = validate_reading(_item(sensor_type=sensor_type, value=value), now=NOW)
    assert isinstance(result, ValidReading) is ok
    if not ok:
        assert isinstance(result, RejectedReading)
        assert "rango" in result.reason


def test_el_rechazo_conserva_lo_recibido_recortado() -> None:
    result = validate_reading(_item(value="x" * 2000), now=NOW)
    assert isinstance(result, RejectedReading)
    assert len(result.raw) <= 500


def test_el_esquema_acepta_texto_iso_y_deja_pasar_lo_demas() -> None:
    batch = ReadingBatch.model_validate(
        {
            "readings": [
                {"sensor_type": "pressure", "measured_at": "2026-11-15T11:00:00+00:00", "value": 5},
                {"sensor_type": "pressure", "measured_at": "no-es-fecha", "value": "x"},
                {},
            ]
        }
    )
    first, second, third = batch.readings
    assert isinstance(first.measured_at, datetime)
    assert isinstance(validate_reading(first.model_dump(), now=NOW), ValidReading)
    assert second.measured_at == "no-es-fecha"
    assert isinstance(validate_reading(second.model_dump(), now=NOW), RejectedReading)
    assert isinstance(validate_reading(third.model_dump(), now=NOW), RejectedReading)


def test_el_lote_tiene_limites() -> None:
    with pytest.raises(ValueError):
        ReadingBatch.model_validate({"readings": []})
    with pytest.raises(ValueError):
        ReadingBatch.model_validate({"readings": [{}] * 1001})
    assert len(ReadingBatch.model_validate({"readings": [{}] * 1000}).readings) == 1000
    assert ReadingIn().value is None
