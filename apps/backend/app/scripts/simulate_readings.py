"""Genera lecturas de sensores simuladas para tener datos de demostración (F6-09).

Uso (desde ``apps/backend``)::

    python -m app.scripts.simulate_readings --hours 24 --interval-seconds 60

Sin ``--equipment`` simula todos los equipos. Las lecturas llevan una marca de tiempo fija
(redondeada al intervalo), así que repetir el comando no duplica datos: las repetidas se ignoran.
"""

import argparse
import random
import sys
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import select

from app.core.database import SessionLocal, mongo_db
from app.db.enums import SensorType
from app.models.infrastructure import EquipmentSystem
from app.schemas.sensors import ReadingBatch, ReadingIn
from app.services import sensors as sensors_service
from app.services.sensor_validation import VALUE_RANGES

# (valor base, variación máxima entre lecturas consecutivas) dentro de los rangos válidos.
_PROFILES: dict[SensorType, tuple[float, float]] = {
    SensorType.temperature: (65.0, 1.5),
    SensorType.vibration: (4.0, 0.4),
    SensorType.pressure: (500.0, 15.0),
}
BATCH_SIZE = 1000


def generate_series(
    rng: random.Random,
    sensor_type: SensorType,
    end: datetime,
    count: int,
    interval_seconds: int,
    *,
    anomaly_rate: float = 0.0,
) -> list[dict[str, Any]]:
    """Genera ``count`` lecturas hasta ``end`` como un paseo aleatorio dentro del rango válido.

    Con ``anomaly_rate`` > 0 algunas lecturas saltan a un valor alto (sin salir del rango válido)
    para que los análisis tengan picos que detectar.
    """
    base, step = _PROFILES[sensor_type]
    low, high = VALUE_RANGES[sensor_type]
    value = base
    readings: list[dict[str, Any]] = []
    for index in range(count):
        value = min(max(value + rng.uniform(-step, step), low), high)
        # Tira suavemente hacia el valor base para que no se aleje indefinidamente.
        value += (base - value) * 0.05
        shown = value
        if anomaly_rate and rng.random() < anomaly_rate:
            shown = min(base * 1.8, high)
        moment = end - timedelta(seconds=(count - 1 - index) * interval_seconds)
        readings.append(
            {
                "sensor_type": sensor_type.value,
                "measured_at": moment.isoformat(),
                "value": round(shown, 3),
            }
        )
    return readings


def _align(moment: datetime, interval_seconds: int) -> datetime:
    """Redondea hacia abajo al intervalo para que dos ejecuciones generen las mismas marcas."""
    seconds = int(moment.timestamp()) // interval_seconds * interval_seconds
    return datetime.fromtimestamp(seconds, tz=UTC)


def main(argv: list[str] | None = None) -> int:
    """Simula y guarda las lecturas; devuelve el código de salida."""
    parser = argparse.ArgumentParser(description="Genera lecturas de sensores simuladas.")
    parser.add_argument(
        "--equipment", type=int, nargs="*", help="Ids de equipo (por defecto, todos)"
    )
    parser.add_argument("--hours", type=float, default=24.0, help="Horas hacia atrás a simular")
    parser.add_argument("--interval-seconds", type=int, default=60, help="Segundos entre lecturas")
    parser.add_argument(
        "--anomaly-rate", type=float, default=0.01, help="Fracción de picos (0 a 1)"
    )
    parser.add_argument("--seed", type=int, default=None, help="Semilla para repetir resultados")
    args = parser.parse_args(argv)
    if args.interval_seconds < 1 or args.hours <= 0 or not 0 <= args.anomaly_rate <= 1:
        print("Error: parámetros fuera de rango", file=sys.stderr)
        return 1

    rng = random.Random(args.seed)
    end = _align(datetime.now(UTC), args.interval_seconds)
    count = max(1, int(args.hours * 3600 / args.interval_seconds))
    with SessionLocal() as db:
        ids = args.equipment or list(
            db.scalars(select(EquipmentSystem.id_equipment).order_by(EquipmentSystem.id_equipment))
        )
        if not ids:
            print("No hay equipos: crea equipos (o ejecuta seed_demo) primero.", file=sys.stderr)
            return 1
        for id_equipment in ids:
            totals = [0, 0, 0]
            for sensor in SensorType:
                series = generate_series(
                    rng, sensor, end, count, args.interval_seconds, anomaly_rate=args.anomaly_rate
                )
                for start in range(0, len(series), BATCH_SIZE):
                    chunk = series[start : start + BATCH_SIZE]
                    result = sensors_service.ingest(
                        db,
                        mongo_db,
                        id_equipment,
                        ReadingBatch(readings=[ReadingIn(**item) for item in chunk]),
                    )
                    totals[0] += result.accepted
                    totals[1] += result.duplicates
                    totals[2] += result.rejected
            print(
                f"Equipo {id_equipment}: {totals[0]} guardadas, "
                f"{totals[1]} repetidas, {totals[2]} rechazadas"
            )
    return 0


if __name__ == "__main__":
    sys.exit(main())
