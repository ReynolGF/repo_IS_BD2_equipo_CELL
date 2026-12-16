"""Prueba de carga del estado operativo de los equipos (F6-10, RF42).

Lanza muchas consultas simultáneas a ``GET /equipment/{id}/status`` y muestra la latencia y qué
parte se sirvió desde la caché de Redis. Solo usa la biblioteca estándar.

Uso (con la API en marcha)::

    python -m app.scripts.load_test --email ana@planta.com --equipment-id 1 \
        --requests 2000 --concurrency 50
"""

import argparse
import getpass
import json
import math
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass


@dataclass(frozen=True)
class Sample:
    """Resultado de una consulta: duración en segundos y origen de la respuesta."""

    seconds: float
    ok: bool
    source: str | None


def percentile(sorted_values: list[float], fraction: float) -> float:
    """Percentil por el método del rango más cercano (``fraction`` entre 0 y 1)."""
    if not sorted_values:
        return 0.0
    index = max(0, min(len(sorted_values) - 1, math.ceil(fraction * len(sorted_values)) - 1))
    return sorted_values[index]


def summarize(samples: list[Sample], elapsed: float) -> dict[str, float]:
    """Calcula totales, errores, peticiones por segundo, percentiles y % servido por caché."""
    good = sorted(s.seconds for s in samples if s.ok)
    cached = sum(1 for s in samples if s.ok and s.source == "cache")
    return {
        "total": float(len(samples)),
        "errors": float(sum(1 for s in samples if not s.ok)),
        "requests_per_second": len(samples) / elapsed if elapsed > 0 else 0.0,
        "p50_ms": percentile(good, 0.50) * 1000,
        "p95_ms": percentile(good, 0.95) * 1000,
        "p99_ms": percentile(good, 0.99) * 1000,
        "max_ms": (good[-1] * 1000) if good else 0.0,
        "cache_percent": (cached * 100 / len(good)) if good else 0.0,
    }


def _login(base_url: str, email: str, password: str) -> str:
    """Inicia sesión y devuelve el token de acceso."""
    request = urllib.request.Request(
        f"{base_url}/auth/login",
        data=json.dumps({"email": email, "password": password}).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        return str(json.load(response)["access_token"])


def _query(url: str, token: str) -> Sample:
    """Hace una consulta y mide cuánto tarda."""
    request = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
    started = time.perf_counter()
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            body = json.load(response)
            return Sample(time.perf_counter() - started, response.status == 200, body.get("source"))
    except (urllib.error.URLError, TimeoutError, ValueError):
        return Sample(time.perf_counter() - started, False, None)


def main(argv: list[str] | None = None) -> int:
    """Ejecuta la prueba y muestra el resumen."""
    parser = argparse.ArgumentParser(description="Prueba de carga del estado operativo.")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", help="Si se omite, se pide por consola")
    parser.add_argument("--equipment-id", type=int, required=True)
    parser.add_argument("--requests", type=int, default=1000)
    parser.add_argument("--concurrency", type=int, default=20)
    args = parser.parse_args(argv)
    if args.requests < 1 or args.concurrency < 1:
        print("Error: --requests y --concurrency deben ser positivos", file=sys.stderr)
        return 1

    base = args.base_url.rstrip("/")
    try:
        token = _login(base, args.email, args.password or getpass.getpass("Contraseña: "))
    except (urllib.error.URLError, KeyError, ValueError) as exc:
        print(f"No se pudo iniciar sesión: {exc}", file=sys.stderr)
        return 1

    url = f"{base}/equipment/{args.equipment_id}/status"
    _query(url, token)  # calienta la caché: la primera consulta va a la base
    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=args.concurrency) as pool:
        samples = list(pool.map(lambda _: _query(url, token), range(args.requests)))
    result = summarize(samples, time.perf_counter() - started)

    print(f"Consultas: {int(result['total'])} con {args.concurrency} hilos")
    print(f"Errores: {int(result['errors'])}")
    print(f"Rendimiento: {result['requests_per_second']:.0f} consultas/s")
    print(
        f"Latencia: p50 {result['p50_ms']:.1f} ms · p95 {result['p95_ms']:.1f} ms · "
        f"p99 {result['p99_ms']:.1f} ms · máx {result['max_ms']:.1f} ms"
    )
    print(f"Servidas desde la caché: {result['cache_percent']:.1f} %")
    return 0 if result["errors"] == 0 else 2


if __name__ == "__main__":
    sys.exit(main())
