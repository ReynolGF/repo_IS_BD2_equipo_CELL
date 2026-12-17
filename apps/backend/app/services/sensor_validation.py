"""Validación pura de lecturas de sensores (sin acceso a bases de datos).

Cada lectura se valida por separado: una lectura incorrecta no impide guardar las demás del lote.
Las incorrectas se separan para revisión con el motivo del rechazo.

Unidades canónicas (los valores se reciben ya convertidos): temperatura en °C, vibración en mm/s
(velocidad RMS) y presión en kPa.
"""

import math
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any

from app.db.enums import SensorType

UNITS: dict[SensorType, str] = {
    SensorType.temperature: "°C",
    SensorType.vibration: "mm/s",
    SensorType.pressure: "kPa",
}

# Rango físicamente plausible de cada sensor; fuera de él se asume un error de medición o de unidad.
VALUE_RANGES: dict[SensorType, tuple[float, float]] = {
    SensorType.temperature: (-100.0, 2000.0),
    SensorType.vibration: (0.0, 500.0),
    SensorType.pressure: (0.0, 100_000.0),
}

# Margen para relojes de sensores ligeramente adelantados.
FUTURE_TOLERANCE = timedelta(minutes=5)

_RAW_LIMIT = 500


@dataclass(frozen=True)
class ValidReading:
    """Lectura válida, lista para guardar."""

    sensor_type: SensorType
    measured_at: datetime
    value: float


@dataclass(frozen=True)
class RejectedReading:
    """Lectura incorrecta, con el motivo y lo recibido (recortado)."""

    reason: str
    raw: str


def _truncate_to_milliseconds(moment: datetime) -> datetime:
    """MongoDB guarda milisegundos: se recorta antes para que la clave lógica sea estable."""
    return moment.replace(microsecond=(moment.microsecond // 1000) * 1000)


def _reject(reason: str, item: Any) -> RejectedReading:
    return RejectedReading(reason=reason, raw=repr(item)[:_RAW_LIMIT])


def validate_reading(
    item: dict[str, Any], *, now: datetime | None = None
) -> ValidReading | RejectedReading:
    """Valida una lectura recibida.

    Args:
        item: Diccionario con ``sensor_type``, ``measured_at`` y ``value``.
        now: Instante actual (inyectable para las pruebas).

    Returns:
        La lectura normalizada (UTC, milisegundos) o el rechazo con su motivo.
    """
    now = now or datetime.now(UTC)
    raw_type = item.get("sensor_type")
    if not isinstance(raw_type, str) or raw_type not in SensorType:
        return _reject("Tipo de sensor desconocido", item)
    sensor_type = SensorType(raw_type)

    moment = item.get("measured_at")
    if not isinstance(moment, datetime):
        return _reject("Fecha y hora de medición ausente o con formato inválido", item)
    if moment.tzinfo is None:
        return _reject("La fecha y hora de medición debe incluir zona horaria", item)
    moment = _truncate_to_milliseconds(moment.astimezone(UTC))
    if moment > now + FUTURE_TOLERANCE:
        return _reject("La fecha y hora de medición está en el futuro", item)

    value = item.get("value")
    if isinstance(value, bool) or not isinstance(value, int | float):
        return _reject("El valor debe ser un número", item)
    value = float(value)
    if not math.isfinite(value):
        return _reject("El valor debe ser finito", item)
    low, high = VALUE_RANGES[sensor_type]
    if not low <= value <= high:
        return _reject(
            f"Valor fuera del rango plausible ({low:g} a {high:g} {UNITS[sensor_type]})", item
        )
    return ValidReading(sensor_type=sensor_type, measured_at=moment, value=value)
