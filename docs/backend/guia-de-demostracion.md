# Guía de demostración

Todo desde la raíz del repositorio, con Docker. La primera vez copia la configuración de ejemplo:

```bash
cp .env.example .env                    # Windows: copy .env.example .env
docker compose up --build -d
```

Esto levanta PostgreSQL, MongoDB, Redis, la API y el frontend:

| Servicio   | URL                        |
| ---------- | -------------------------- |
| Frontend   | http://localhost:3000      |
| API / docs | http://localhost:8000/docs |
| Salud      | http://localhost:8000/health/ready |

## 1. Datos de ejemplo (F1-11)

```bash
docker compose exec api python -m app.scripts.seed_demo
```

Crea 8 usuarios, 2 líneas, 4 equipos, 12 tareas, 2 planes (uno en ejecución con intervenciones y una
reinspección, otro recién generado). Contraseña de todos: `demo-clave-1` (cámbiala con
`--password`). Usuarios: `admin@demo.cell`, `jefe@demo.cell`, `tecnico1@demo.cell`,
`tecnico2@demo.cell`, `operario1@demo.cell`…`operario4@demo.cell`. Es idempotente: si ya existe
`admin@demo.cell` no modifica nada.

## 2. Abrir la aplicación web

Entra en http://localhost:3000. En el login, los botones de cuenta de demostración autocompletan
las mismas credenciales que crea `seed_demo` (contraseña común `demo-clave-1`):

| Perfil         | Correo               |
| -------------- | -------------------- |
| Administrador  | `admin@demo.cell`    |
| Jefe de planta | `jefe@demo.cell`     |
| Técnico        | `tecnico1@demo.cell` |
| Operario       | `operario1@demo.cell` |

## 3. Lecturas de sensores simuladas (F6-09)

```bash
docker compose exec api python -m app.scripts.simulate_readings --hours 24 --interval-seconds 60
```

Genera temperatura, vibración y presión de todos los equipos (con algún pico). Opciones:
`--equipment 1 2`, `--anomaly-rate 0.02`, `--seed 42`. Repetirlo no duplica lecturas.

## 4. Recorrido sugerido en la API (http://localhost:8000/docs)

1. `POST /auth/login` con `tecnico1@demo.cell`; pulsar **Authorize**.
2. `GET /lines`, `GET /plans`, `POST /plans/{id}/validate` (el plan generado).
3. Con `jefe@demo.cell`: `POST /plans/{id}/review`.
4. Con `operario1@demo.cell`: `GET /reinspections` y los planes asignados.
5. Reportes: `GET /reports/top-non-compliance`, `/reports/lines-comparison`,
   `/reports/reinspection-vs-shift`; añadir `?format=pdf` para descargar y `?sort_by=...&order=desc`
   para ordenar.
6. Sensores: `GET /equipment/{id}/readings/stats` y `GET /equipment/{id}/status`.

## 5. Prueba de carga del estado operativo (F6-10)

```bash
docker compose exec api python -m app.scripts.load_test \
    --email operario1@demo.cell --password demo-clave-1 \
    --equipment-id 1 --requests 2000 --concurrency 50
```

Muestra errores, consultas por segundo, latencias p50/p95/p99 y el porcentaje servido desde Redis
(`source = cache`). Código de salida 2 si hubo errores. Para comparar, repite con Redis detenido
(`docker compose stop redis`): el estado se sirve desde PostgreSQL y la latencia sube.

## 6. Producción

Definir `APP_ENV=production` y una `SECRET_KEY` propia de al menos 32 caracteres
(`python -c "import secrets; print(secrets.token_urlsafe(48))"`); sin ella la API no arranca.
Ajustar también `CORS_ORIGINS` y `VITE_API_URL` al dominio público real y reconstruir el frontend
con `docker compose up --build -d`.
