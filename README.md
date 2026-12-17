# Cell — Sistema de Gestión de Planes de Mantenimiento Industrial

Aplicación web para la generación automática de planes de mantenimiento en una planta industrial
(proyecto de Bases de Datos II e Ingeniería de Software).

## 1. Estructura y visión general del sistema

| Capa               | Tecnología                                                                                              | Ubicación                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Frontend SPA       | React 19 + TypeScript + Vite 8 + TanStack Router + TanStack Query + Zustand + Zod + Axios + CSS Modules | `apps/frontend/gestion-planes-mantenimiento` |
| API REST           | FastAPI (Python 3.12) + Pydantic v2 + SQLAlchemy 2 síncrono + Alembic                                   | `apps/backend/app`                           |
| Datos relacionales | PostgreSQL 16 (fuente de verdad del dominio)                                                            | PostgreSQL                                   |
| Series temporales  | MongoDB 7 (colección time-series `sensor_readings` y colección `sensor_readings_rejected`)              | MongoDB                                      |
| Caché              | Redis 7 (estado operativo de equipos, TTL 300 s)                                                        | Redis                                        |

El **backend** expone una API REST con JWT bajo `/auth`, `/users`, `/lines`,
`/equipment`, `/tasks`, `/plans`, `/operators`, `/interventions`, `/reinspections`,
`/reports` y los endpoints de sensores y estado operativo
(`/equipment/{id}/readings*`, `/equipment/{id}/status`, `/lines/{id}/equipment-status`,
`/lines/{id}/readings/stats`). El
**frontend** consume esa API a través de una capa de servicios con validación Zod de
respuestas, gestión de caché con TanStack Query y control de acceso de UI basado en roles
(el backend sigue siendo la autoridad final).

## 2. Estado del proyecto en una vista

- **Frontend:** 21 rutas de página (20 internas + `/login`, más layouts y rutas padre), 12 features
  (`auth`, `dashboard`, `lines`, `systems`, `tasks`, `shifts`, `operators`, `technicians`,
  `plans`, `execution`, `sensores`, `reports`), 56 archivos de prueba y 853 pruebas
  unitarias/de componente (Vitest + Testing Library + jsdom).
- **Alineación con el backend:** la UI refleja el comportamiento real del backend:
  reportes disponibles para todos los roles con alcance de líneas por rol, estado operativo de
  sensores accesible al operario (solo lectura), simulación de lecturas opt-in, asignación de
  planes en estados permitidos con operarios activos y fecha local, autorizaciones por línea
  en técnicos, reinspecciones solo `pendiente`/`atendida`, filtrado por todas las líneas de un
  equipo y textos coherentes con las reglas reales.
- **Backend:** FastAPI 1.0.0 con fases 2–8 implementadas (usuarios/seguridad, líneas/equipos/
  tareas, planes, ejecución/reinspecciones, sensores/caché, reportes y cierre con `seed_demo`,
  `simulate_readings` y `load_test`). Las pruebas de integración requieren
  Docker/PostgreSQL/MongoDB/Redis (`pytest`).
- **Estado de validación del frontend:** `oxlint` sin errores, `tsc -b` sin errores,
  `vitest run` 56/56 archivos y 853/853 pruebas, `vite build` exitoso.

## 3. Cómo levantar el proyecto para probarlo

Requisitos: **Git** y **Docker Desktop con Docker Compose** (en Windows, con backend WSL 2).

```bash
git clone <url-del-repo>
cd <repo>
cp .env.example .env
docker compose up --build -d
```

En Windows (PowerShell/CMD), usa `copy .env.example .env` en lugar de `cp`.

El primer arranque construye las imágenes, crea las bases de datos, aplica las migraciones de
Alembic y levanta los cinco servicios:

| Servicio   | URL / puerto                       | Qué es                                              |
| ---------- | ---------------------------------- | --------------------------------------------------- |
| `frontend` | http://localhost:3000              | SPA React compilada y servida por Nginx             |
| `api`      | http://localhost:8000              | API FastAPI; Swagger en http://localhost:8000/docs  |
| `api`      | http://localhost:8000/health/ready | Comprueba PostgreSQL, MongoDB y Redis               |
| `postgres` | `localhost:5433` (host)            | PostgreSQL 16 (desde Docker se usa `postgres:5432`) |
| `mongo`    | `localhost:27018` (host)           | MongoDB 7 (desde Docker se usa `mongo:27017`)       |
| `redis`    | `localhost:6380` (host)            | Redis 7 (desde Docker se usa `redis:6379`)          |

Los puertos del host para las bases se pueden cambiar en `.env` (`POSTGRES_HOST_PORT`,
`MONGO_HOST_PORT`, `REDIS_HOST_PORT`); los valores por defecto evitan chocar con PostgreSQL
local en 5432. El frontend se compila con `VITE_API_URL=http://localhost:8000` (también
configurable en `.env`); si cambias esa URL o el host de la API, reconstruye el frontend con
`docker compose up --build -d`.

#### Cargar datos de demostración con Docker

Con la aplicación arriba, carga los usuarios y datos de ejemplo (es idempotente):

```bash
docker compose exec api python -m app.scripts.seed_demo
docker compose exec api python -m app.scripts.simulate_readings --hours 24 --interval-seconds 60
```

El primer comando crea 8 usuarios, 2 líneas, 4 equipos, 12 tareas, 2 planes, intervenciones y
una reinspección. El segundo genera lecturas históricas de temperatura, vibración y presión para
todos los equipos (necesarias para `/sensors`, criticidad y reportes). También puedes generar
lecturas bajo demanda desde la propia interfaz o con `simulate_readings`.

#### Comandos útiles de Docker

```bash
docker compose ps                    # estado de los contenedores
docker compose logs -f api           # logs de la API
docker compose logs -f frontend      # logs de Nginx
docker compose stop                  # detener sin borrar datos
docker compose up -d                 # volver a arrancar
docker compose up --build -d         # reconstruir tras cambios de código o .env
docker compose down                  # detener y quitar contenedores (conserva volúmenes)
docker compose down -v               # detener y borrar también las bases de datos
```

Si necesitas crear un administrador adicional en lugar de usar el seed:

```bash
docker compose exec api python -m app.scripts.create_admin --name "Ana Pérez" --email ana@planta.com
```

#### Producción con Docker

Para un entorno fuera de desarrollo local, define `APP_ENV=production` y una `SECRET_KEY` propia
de al menos 32 caracteres (por ejemplo `python -c "import secrets; print(secrets.token_urlsafe(48))"`).
Sin una clave válida la API no arranca. Ajusta también `CORS_ORIGINS` y `VITE_API_URL` al dominio
público real y reconstruye el frontend.

### 3.3 Cuentas de demostración (aplican a ambas opciones)

La contraseña de todas las cuentas es **`demo-clave-1`** (configurable con `--password` en
`seed_demo`). Los botones de cuenta demo del login autocompletan estas mismas credenciales:

| Perfil         | Correo                |
| -------------- | --------------------- |
| Administrador  | `admin@demo.cell`     |
| Jefe de planta | `jefe@demo.cell`      |
| Técnico        | `tecnico1@demo.cell`  |
| Operario       | `operario1@demo.cell` |

El seed crea además `tecnico2@demo.cell` y `operario2@demo.cell`…`operario4@demo.cell`.

## 4. Desarrollo y pruebas manuales (opcional)

Si quieres ejecutar el código por separado, revisar la calidad o correr pruebas automáticas:

### 4.1 Backend local

Si partes de una PC sin el arranque preparado de la §3.1, puedes levantar las bases con Docker y
ejecutar la API en el host (puertos 5433, 27018 y 6380 por defecto, definidos en `.env.example`):

```bash
copy .env.example .env          # una sola vez; las URLs locales apuntan a los puertos del host
docker compose up -d postgres mongo redis

cd apps/backend
python -m venv .venv
.venv\Scripts\activate          # Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
```

Calidad y pruebas del backend:

```bash
cd apps/backend
ruff check .
ruff format --check .
mypy app
pytest                        # todas (las de integración requieren Docker)
pytest -m "not integration"   # solo las unitarias
```

### 4.2 Frontend local

```bash
cd apps/frontend/gestion-planes-mantenimiento
npm install
npm run dev                     # Vite en http://localhost:5173 (CORS permitido en .env.example)
npm run lint                    # oxlint
npm run typecheck               # tsc -b
npm test                        # vitest run
npm run build                   # build de producción en dist/
```

Si lo ejecutas en local, la API debe estar en `http://localhost:8000` (`VITE_API_URL` por defecto)
y el backend permite CORS para `http://localhost:5173` y `http://localhost:3000`.

## 5. Migraciones de base de datos

El esquema lo gestiona Alembic (`apps/backend/alembic/versions/`). Con Docker se aplican solas al
arrancar la API (`alembic upgrade head`); con el arranque local de §3.1 el script también las
aplica en cada inicio. Sin Docker ni el script, desde `apps/backend` y con el entorno virtual
activo:

```bash
alembic upgrade head        # aplica todas las migraciones
alembic downgrade base      # deshace todo (borra los datos)
alembic current             # versión aplicada
```

Cuando cambies un modelo, genera la migración y **revísala antes de confirmarla**:

```bash
alembic revision --autogenerate -m "describe el cambio"
```

La primera migración (`3f1c2a9d7b10_esquema_inicial.py`) está escrita a mano y la prueba
`tests/integration/test_migrations.py` comprueba que produce exactamente el esquema de los
modelos; si cambias un modelo sin migración, esa prueba falla.

## 6. Datos de demostración, sensores simulados y prueba de carga

Con Docker, estos comandos se ejecutan desde la raíz del repositorio:

```bash
docker compose exec api python -m app.scripts.seed_demo              # usuarios, líneas, planes
docker compose exec api python -m app.scripts.simulate_readings      # lecturas de sensores
docker compose exec api python -m app.scripts.load_test --email operario1@demo.cell --password demo-clave-1 --equipment-id 1
```

En el arranque local de §3.1, `seed_demo` se ejecuta automáticamente; para las lecturas simuladas
puedes pulsar **Simular lecturas** en la pantalla de Sensores (técnico/admin) o ejecutar el script
equivalente dentro de `apps/backend` con el entorno virtual del proyecto:

```powershell
cd apps/backend
.venv\Scripts\python.exe -m app.scripts.simulate_readings --hours 24 --interval-seconds 60
```

Pasos completos en [docs/backend/guia-de-demostracion.md](docs/backend/guia-de-demostracion.md).
Fuera de desarrollo, define `APP_ENV=production` y una `SECRET_KEY` propia de 32 caracteres o
más.

## 7. Documentación

### 7.1 Frontend (`docs/frontend/`)

| Documento                                                        | Contenido                                                                                                            |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [`architecture.md`](./docs/frontend/architecture.md)             | Arquitectura general frontend + backend, capas, patrones, flujo de arranque, manejo de errores, decisiones técnicas. |
| [`project-structure.md`](./docs/frontend/project-structure.md)   | Estructura de directorios, convenciones de nombres, responsabilidad de cada carpeta y archivo clave.                 |
| [`routing.md`](./docs/frontend/routing.md)                       | Rutas file-based de TanStack Router, guards, permisos de UI, search params, navegación y 404/error.                  |
| [`components.md`](./docs/frontend/components.md)                 | Catálogo de componentes compartidos, layout y componentes por feature; jerarquía de composición.                     |
| [`hooks.md`](./docs/frontend/hooks.md)                           | Hooks personalizados: consultas, mutaciones, contexto, estado local y side effects.                                  |
| [`services.md`](./docs/frontend/services.md)                     | Servicios HTTP, repositorios, casos de uso, mappers, fábricas y estrategias PDF.                                     |
| [`state-management.md`](./docs/frontend/state-management.md)     | Zustand, TanStack Query, Context + reducer, estado URL, stores externos.                                             |
| [`api-integration.md`](./docs/frontend/api-integration.md)       | Contrato HTTP utilizado, endpoints frontend↔backend, errores, validación, PDFs y brechas detectadas.                 |
| [`authentication.md`](./docs/frontend/authentication.md)         | Login JWT, sesión, almacenamiento de token, roles, permisos y autorización por línea (frontend + backend).           |
| [`data-models.md`](./docs/frontend/data-models.md)               | Modelo relacional PostgreSQL, MongoDB/Redis, modelos de dominio del frontend y mapeos.                               |
| [`functional-modules.md`](./docs/frontend/functional-modules.md) | Funcionalidades reales por módulo (frontend y reglas de negocio del backend, fases 2–7).                             |
| [`data-flows.md`](./docs/frontend/data-flows.md)                 | Diagramas de secuencia y flujo de datos de los procesos principales.                                                 |
| [`dependencies.md`](./docs/frontend/dependencies.md)             | Dependencias npm y Python, scripts, variables de entorno e infraestructura Docker.                                   |

### 7.2 Backend y documentación unificada

- Guía de demostración (Docker, seed, lecturas simuladas, carga): [docs/backend/guia-de-demostracion.md](docs/backend/guia-de-demostracion.md)
- Decisiones del backend: [docs/backend/decisiones-backend.md](docs/backend/decisiones-backend.md)
- Cobertura de requisitos (RF1–RF42 y requisitos de la asignatura): [docs/backend/cobertura-de-requisitos.md](docs/backend/cobertura-de-requisitos.md)
- Reportes y PDF: [docs/backend/reportes.md](docs/backend/reportes.md)
- Documentación técnica unificada (frontend + backend en un solo documento): [docs/Documentation.md](docs/Documentation.md)

Más detalles de convenciones en [CONTRIBUTING.md](CONTRIBUTING.md).

### 7.3 Cómo leer la documentación del frontend

1. Empezar por [`architecture.md`](./docs/frontend/architecture.md) para el mapa mental.
2. Seguir por [`project-structure.md`](./docs/frontend/project-structure.md) y [`routing.md`](./docs/frontend/routing.md).
3. Para desarrollar una funcionalidad: [`functional-modules.md`](./docs/frontend/functional-modules.md) →
   [`data-flows.md`](./docs/frontend/data-flows.md) → [`services.md`](./docs/frontend/services.md) y [`hooks.md`](./docs/frontend/hooks.md).
4. Para tocar API, autenticación o datos: [`api-integration.md`](./docs/frontend/api-integration.md),
   [`authentication.md`](./docs/frontend/authentication.md), [`data-models.md`](./docs/frontend/data-models.md).
