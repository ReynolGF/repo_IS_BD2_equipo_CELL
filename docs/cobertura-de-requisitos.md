# Cobertura de requisitos (cierre, Fase 8)

## Requisitos funcionales

| RF | Tema | Dónde | Documento |
|---|---|---|---|
| RF1–RF8 | Líneas, equipos, tareas y su consulta | `api/lines.py`, `equipment.py`, `tasks.py` | `lineas-equipos-y-tareas.md` |
| RF9–RF16 | Generación, validación, revisión y estados de planes | `api/plans.py`, `generators/`, `services/plan_*` | `planes.md` |
| RF17–RF24 | Asignación, intervenciones y reinspecciones | `api/execution.py`, `reinspections.py` | `ejecucion-y-reinspecciones.md` |
| RF25–RF34 | Reportes, PDF y ordenación | `api/reports.py` | `reportes.md` |
| RF35–RF37 | Usuarios, roles y autorización por línea | `api/auth.py`, `users.py`, `authorizations.py` | `seguridad-y-usuarios.md` |
| RF38–RF40 | Lecturas de sensores en MongoDB y sus agregados | `api/sensors.py` | `sensores-y-cache.md` |
| RF41–RF42 | Estado operativo y su caché en Redis | `api/equipment.py` (`/status`) | `sensores-y-cache.md` |

Total: 8 + 8 + 8 + 10 + 3 + 3 + 2 = 42 requisitos. Todos tienen implementación de backend.

## Requisitos de Ingeniería de Software

| # | Requisito | Estado |
|---|---|---|
| 1 | Control de versiones | GitHub, ramas por issue y PR con `Closes #N` (`CONTRIBUTING.md`) |
| 2 | Planificación con herramienta CASE | Issues F0–F8 listas; falta crear el tablero de GitHub Projects |
| 3 | Multiplataforma | Docker Compose; verificar en Windows y Linux |
| 4 | Todos los requisitos funcionales | Backend completo (tabla anterior); falta el frontend |
| 5 | Buenas prácticas y docstrings | Ruff con reglas `D` (estilo Google) en todo `app/` |
| 6 | Al menos dos patrones | **Repository** (`app/repositories`), **Strategy** (`app/generators/strategies.py`) y **Observer** (`app/core/events.py`) |
| 7 | Arquitectura desacoplada | Capas api → services → repositories → models; excepciones de dominio sin HTTP |
| 8 | Pruebas unitarias | Backend: `tests/unit` (sin Docker) y `tests/integration` (testcontainers); frontend pendiente |

Los seis primeros son indispensables para aprobar la asignatura.

## Requisitos de Bases de Datos II

| Requisito | Solución |
|---|---|
| Esquema relacional normalizado | PostgreSQL, 18 tablas en 3FN, restricciones con nombre (`docs/modelo-de-datos.md`) |
| Histórico de sensores aparte y rápido para análisis por período | MongoDB, colección de series temporales (`sensor_readings`) |
| Estado operativo consultable de forma inmediata y simultánea | Redis, caché cache-aside con TTL de 300 s; prueba con `app.scripts.load_test` |
| Consultas y reportes | `repositories/reports.py` (agregaciones, `corr`, `FILTER`) |
