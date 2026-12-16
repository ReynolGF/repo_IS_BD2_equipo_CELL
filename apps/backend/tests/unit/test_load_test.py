import random
from datetime import UTC, datetime

import pytest

from app.db.enums import SensorType
from app.scripts.load_test import Sample, percentile, summarize
from app.scripts.simulate_readings import generate_series
from app.services.sensor_validation import VALUE_RANGES


def test_percentil_por_rango_mas_cercano() -> None:
    values = [float(n) for n in range(1, 101)]
    assert percentile(values, 0.50) == 50.0
    assert percentile(values, 0.95) == 95.0
    assert percentile(values, 0.99) == 99.0
    assert percentile([], 0.5) == 0.0
    assert percentile([4.0], 0.99) == 4.0


def test_resumen_de_la_prueba_de_carga() -> None:
    samples = [
        Sample(0.010, True, "cache"),
        Sample(0.020, True, "cache"),
        Sample(0.030, True, "database"),
        Sample(0.500, False, None),
    ]
    result = summarize(samples, elapsed=2.0)
    assert result["total"] == 4 and result["errors"] == 1
    assert result["requests_per_second"] == 2.0
    assert result["cache_percent"] == pytest.approx(200 / 3)
    assert result["max_ms"] == pytest.approx(30.0)


def test_resumen_sin_respuestas_correctas() -> None:
    result = summarize([Sample(0.1, False, None)], elapsed=1.0)
    assert result["p95_ms"] == 0.0 and result["cache_percent"] == 0.0


@pytest.mark.parametrize("sensor", list(SensorType))
def test_lecturas_simuladas_dentro_del_rango_y_ordenadas(sensor: SensorType) -> None:
    end = datetime(2026, 12, 1, 12, 0, tzinfo=UTC)
    series = generate_series(random.Random(1), sensor, end, 500, 60, anomaly_rate=0.05)
    low, high = VALUE_RANGES[sensor]
    assert len(series) == 500
    assert all(low <= item["value"] <= high for item in series)
    moments = [item["measured_at"] for item in series]
    assert moments == sorted(moments) and len(set(moments)) == 500
    assert moments[-1] == end.isoformat()


def test_la_misma_semilla_da_la_misma_serie() -> None:
    end = datetime(2026, 12, 1, tzinfo=UTC)
    a = generate_series(random.Random(3), SensorType.pressure, end, 50, 30)
    b = generate_series(random.Random(3), SensorType.pressure, end, 50, 30)
    assert a == b
